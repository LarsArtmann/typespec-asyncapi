import {
  chromium,
  defineConfig,
  devices,
  firefox,
  webkit,
} from "@playwright/test";
import { existsSync } from "node:fs";

const engines = [
  { name: "chromium", type: chromium, device: devices["Desktop Chrome"] },
  { name: "firefox", type: firefox, device: devices["Desktop Firefox"] },
  { name: "webkit", type: webkit, device: devices["Desktop Safari"] },
];

const missing = engines
  .filter((engine) => !existsSync(engine.type.executablePath()))
  .map((engine) => `${engine.name}: ${engine.type.executablePath()}`);

if (missing.length > 0) {
  throw new Error(
    [
      "No browser build found for the Playwright projects:",
      ...missing.map((line) => `  - ${line}`),
      "Every test would fail with a launch timeout, so the run stops here.",
      "Inside the repository's dev shell, PLAYWRIGHT_BROWSERS_PATH points at",
      "the packaged browsers; elsewhere install them with",
      "  pnpm --filter typespec-asyncapi-website exec playwright install chromium firefox webkit",
    ].join("\n"),
  );
}

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 30_000,
  retries: 1,
  use: {
    baseURL: "http://127.0.0.1:4321",
  },
  webServer: {
    command: "pnpm run preview --host 127.0.0.1 --port 4321",
    url: "http://127.0.0.1:4321/",
    reuseExistingServer: true,
    timeout: 60_000,
  },
  projects: engines.map((engine) => ({
    name: engine.name,
    use: { ...engine.device },
  })),
});
