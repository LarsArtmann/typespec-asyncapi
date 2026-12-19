// Screenshots of the built site for a visual review.
//
// Run the preview first (`pnpm run preview`), then `pnpm run review:shots`
// inside the dev shell, which provides the browser builds. The images land
// in test-results/review/ (ignored by git): one per section of the landing
// page at three widths, the page actions and the feedback prompt of two
// guide pages, and two social cards. A smaller WebP copy of each image sits
// in webp/ for a review record.
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const origin = process.env.PREVIEW_ORIGIN ?? "http://127.0.0.1:4321";
const output = join("test-results", "review");
const viewports = [
  { name: "1440", width: 1440, height: 900 },
  { name: "768", width: 768, height: 1024 },
  { name: "390", width: 390, height: 844 },
];
const guides = ["guides/schemas", "guides/mixing-with-openapi"];
const cards = ["home", "guides/mixing-with-openapi"];

mkdirSync(output, { recursive: true });

const probe = await fetch(origin);
if (!probe.ok) {
  console.error(
    `${origin} answers ${probe.status}. Start the preview first: pnpm run preview`,
  );
  process.exit(1);
}

async function settle(page) {
  await page.goto(`${origin}/`, { waitUntil: "networkidle" });
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 60));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(800);
}

const browser = await chromium.launch();
for (const viewport of viewports) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    deviceScaleFactor: 1,
    // The review-only style below is an inline style the site's policy refuses.
    bypassCSP: true,
  });
  const page = await context.newPage();
  await settle(page);
  await page.screenshot({
    path: join(output, `home-${viewport.name}-top.png`),
  });
  // The header element itself has no height; its child is the sticky bar.
  await page
    .locator("header > *")
    .first()
    .screenshot({
      path: join(output, `home-${viewport.name}-header.png`),
      timeout: 5000,
    });
  // The sticky bar inside the header would cover the top of every section image.
  await page.addStyleTag({
    content: "header, header > * { position: static !important; }",
  });
  const sections = page.locator("main section, main > div");
  const count = await sections.count();
  for (let index = 0; index < count; index += 1) {
    const section = sections.nth(index);
    const box = await section.boundingBox();
    if (!box || box.height < 40 || !(await section.isVisible())) continue;
    const name = `home-${viewport.name}-section-${index}.png`;
    await section
      .screenshot({ path: join(output, name), timeout: 5000 })
      .catch(() =>
        console.error(`section ${index} at ${viewport.name}: not captured`),
      );
  }
  await page
    .locator("footer")
    .first()
    .screenshot({ path: join(output, `home-${viewport.name}-footer.png`) });
  for (const slug of viewport.name === "390" ? guides.slice(1) : guides) {
    const stem = slug.replaceAll("/", "-");
    await page.goto(`${origin}/${slug}/`, { waitUntil: "networkidle" });
    await page.screenshot({
      path: join(output, `${stem}-${viewport.name}-top.png`),
    });
    await page
      .locator(".page-actions")
      .first()
      .screenshot({ path: join(output, `${stem}-actions.png`) });
    const feedback = page.locator(".page-feedback").first();
    await feedback.scrollIntoViewIfNeeded();
    await feedback.screenshot({ path: join(output, `${stem}-feedback.png`) });
  }
  await context.close();
}
{
  const context = await browser.newContext();
  for (const slug of cards) {
    const response = await context.request.get(`${origin}/og/${slug}.png`);
    if (!response.ok()) {
      console.error(`social card of ${slug}: status ${response.status()}`);
      process.exit(1);
    }
    writeFileSync(
      join(output, `og-${slug.replaceAll("/", "-")}.png`),
      await response.body(),
    );
  }
  await context.close();
}
await browser.close();

mkdirSync(join(output, "webp"), { recursive: true });
for (const file of readdirSync(output).filter((name) =>
  name.endsWith(".png"),
)) {
  const path = join(output, file);
  const metadata = await sharp(path).metadata();
  const width = Math.min(metadata.width ?? 1100, 1100);
  const height = Math.round(
    ((metadata.height ?? 1) * width) / (metadata.width ?? 1),
  );
  await sharp(path)
    .resize({ width, height, fit: "fill" })
    .webp({ quality: 78 })
    .toFile(join(output, "webp", file.replace(/\.png$/u, ".webp")));
}
console.log(
  `${readdirSync(output).filter((name) => name.endsWith(".png")).length} screenshots in ${output}, WebP copies in ${output}/webp`,
);
