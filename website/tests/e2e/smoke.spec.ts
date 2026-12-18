import { expect, test } from "@playwright/test";

test("landing page loads with hero and header nav", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/AsyncAPI/i);
  await expect(page.locator("header nav")).toBeVisible();
  await expect(page.locator("main")).toBeVisible();
});

test("docs search page responds", async ({ page }) => {
  await page.goto("/search/");
  await expect(page.locator("main")).toBeVisible();
});

test("faq page exposes FAQPage JSON-LD", async ({ page }) => {
  await page.goto("/faq/");
  const ld = await page
    .locator('script[type="application/ld+json"]')
    .first()
    .textContent();
  expect(ld).toBeTruthy();
  const parsed = JSON.parse(ld ?? "{}") as { "@type"?: string };
  expect(parsed["@type"]).toBe("FAQPage");
});

test("a guide page exposes TechArticle and BreadcrumbList JSON-LD", async ({
  page,
}) => {
  await page.goto("/guides/schemas/");
  const documents = await page
    .locator('script[type="application/ld+json"]')
    .evaluateAll((scripts) =>
      scripts.map((script) => JSON.parse(script.textContent ?? "{}")),
    );
  const types = documents.flatMap((document: { "@graph"?: object[] }) =>
    (document["@graph"] ?? [document]).map(
      (node) => (node as { "@type"?: string })["@type"],
    ),
  );
  expect(types).toStrictEqual(["TechArticle", "BreadcrumbList"]);
});

test("a guide page offers its Markdown to view and to copy", async ({
  page,
  request,
}) => {
  await page.addInitScript(() => {
    window.navigator.clipboard.writeText = async () => undefined;
  });
  await page.goto("/guides/schemas/");
  const view = page.locator('a[href="/_page-markdown/guides/schemas.txt"]');
  await expect(view).toHaveText("View as Markdown");
  const copy = page.locator("[data-copy-markdown]");
  await expect(copy).toBeVisible();
  await copy.click();
  await expect(copy).toHaveText("Copied");
  const markdown = await request.get("/_page-markdown/guides/schemas.txt");
  expect(markdown.status()).toBe(200);
  expect(await markdown.text()).toMatch(/^# Schema Generation\n/u);
});

test("a guide page asks for feedback and links a prefilled issue", async ({
  page,
}) => {
  await page.goto("/guides/schemas/");
  const feedback = page.locator(".page-feedback");
  await expect(feedback).toContainText("Was this page helpful?");
  const href = await feedback.locator("a").getAttribute("href");
  expect(href).toMatch(/issues\/new\?/u);
  const query = new URL(href ?? "").searchParams;
  expect(query.get("title")).toBe("Docs: Schema Generation");
  expect(query.get("labels")).toBe("documentation");
  expect(query.get("body")).toContain(
    "Page: https://typespec-asyncapi.lars.software/guides/schemas/",
  );
});

test("the 404 page offers no Markdown", async ({ page }) => {
  await page.goto("/404/");
  await expect(page.locator("main")).toBeVisible();
  await expect(page.locator("[data-copy-markdown]")).toHaveCount(0);
  await expect(page.locator(".page-actions")).toHaveCount(0);
  await expect(page.locator(".page-feedback")).toHaveCount(0);
});

test("copy button copies the emitted document", async ({ page }) => {
  await page.addInitScript(() => {
    window.navigator.clipboard.writeText = async () => undefined;
  });
  await page.goto("/");
  const copy = page.locator("[data-copy-target]").first();
  await expect(copy).toBeVisible();
  await copy.click();
  await expect(copy).toBeEnabled();
});
