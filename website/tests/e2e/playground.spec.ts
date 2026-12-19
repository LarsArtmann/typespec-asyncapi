import { expect, test } from "@playwright/test";

const status = "[data-playground-status]";
const input = "[data-playground-input]";
const output = "[data-playground-output]";
const backdrop = "[data-playground-highlight]";
const diagnostics = "[data-playground-diagnostics]";

async function openPlayground(page: import("@playwright/test").Page) {
  await page.goto("/");
  await page.locator("[data-playground]").scrollIntoViewIfNeeded();
  await expect(page.locator(status)).toHaveAttribute("data-tone", "ok");
  await expect(page.locator(output)).toHaveAttribute("data-state", "ready");
}

test("the playground loads its compiler only once the section is in view", async ({
  page,
}) => {
  const engineRequests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/playground/engine.js")) {
      engineRequests.push(request.url());
    }
  });
  await page.goto("/");
  await expect(page.locator(status)).toHaveText("Waiting to load");
  expect(engineRequests).toHaveLength(0);

  await page.locator("[data-playground]").scrollIntoViewIfNeeded();
  await expect(page.locator(status)).toHaveAttribute("data-tone", "ok");
  expect(engineRequests).toHaveLength(1);
  await expect(page.locator(output)).toContainText("asyncapi: 3.1.0");
});

test("typed input recompiles after a debounce and the backdrop follows the editor", async ({
  page,
}) => {
  await openPlayground(page);
  const editor = page.locator(input);
  const document = page.locator(output);
  const highlight = page.locator(backdrop);
  const source = await editor.inputValue();
  expect(source).toContain('title: "Orders"');

  const typed = source.replace('title: "Orders"', 'title: "Debounce probe"');
  const before = Date.now();
  await editor.fill(typed);
  await expect(document).toContainText("title: Debounce probe");
  const elapsed = Date.now() - before;
  expect(elapsed).toBeGreaterThanOrEqual(300);
  await expect(page.locator(status)).toHaveAttribute("data-tone", "ok");

  expect(await highlight.textContent()).toBe(`${typed} `);

  const long = `${typed}\n${"// filler line\n".repeat(150)}`;
  await editor.fill(long);
  await expect(page.locator(status)).toHaveAttribute("data-tone", "ok");
  const editorHeight = await editor.evaluate((element) => element.offsetHeight);
  expect(await highlight.evaluate((element) => element.style.height)).toBe(
    `${editorHeight}px`,
  );
  await editor.evaluate((element) => {
    element.scrollTop = 160;
  });
  await expect
    .poll(() => highlight.evaluate((element) => element.scrollTop))
    .toBe(160);

  const scrollbars = await editor.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      scrollbarWidth: style.scrollbarWidth,
      webkitDisplay: getComputedStyle(element, "::-webkit-scrollbar").display,
    };
  });
  expect(
    scrollbars.scrollbarWidth === "none" || scrollbars.webkitDisplay === "none",
  ).toBe(true);
});

test("an invalid spec shows the compiler's errors and the reset restores the example", async ({
  page,
}) => {
  await openPlayground(page);
  const editor = page.locator(input);
  const document = page.locator(output);
  const initial = await page
    .locator('pre[data-example-source="kafka"]')
    .textContent();

  await editor.fill("model {");
  await expect(document).toHaveAttribute("data-state", "empty");
  await expect(page.locator(diagnostics)).toBeVisible();
  const errors = page.locator(`${diagnostics} li[data-severity="error"]`);
  expect(await errors.count()).toBeGreaterThan(0);
  await expect(page.locator(status)).toHaveText(
    "No document emitted — fix the errors below.",
  );
  await expect(page.locator(status)).toHaveAttribute("data-tone", "error");

  await page.locator("[data-playground-reset]").click();
  await expect(editor).toHaveValue(initial ?? "");
  await expect(document).toHaveAttribute("data-state", "ready");
  await expect(document).toContainText("asyncapi: 3.1.0");
  await expect(page.locator(diagnostics)).toBeHidden();

  const mqttSource = await page
    .locator('pre[data-example-source="mqtt"]')
    .textContent();
  await page.locator('button[data-playground-example="mqtt"]').click();
  await expect(editor).toHaveValue(mqttSource ?? "");
  await expect(document).toContainText("title: Sensors");
  await expect(
    page.locator('button[data-playground-example="mqtt"]'),
  ).toHaveAttribute("data-active", "true");
});
