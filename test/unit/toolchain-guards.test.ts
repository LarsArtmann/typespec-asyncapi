import { readFile } from "node:fs/promises";

import { parse } from "yaml";

import pkg from "../../package.json" with { type: "json" };

async function workspaceConfig(): Promise<Record<string, unknown>> {
  const text = await readFile(
    new URL("../../pnpm-workspace.yaml", import.meta.url),
    "utf8",
  );
  return parse(text) as Record<string, unknown>;
}

describe("toolchain guards", () => {
  it("pins the package manager", () => {
    expect(pkg.packageManager).toMatch(/^pnpm@\d+\.\d+\.\d+/);
  });

  it("keeps tsx out of the dependencies", () => {
    expect(pkg.dependencies).not.toHaveProperty("tsx");
    expect(pkg.devDependencies).not.toHaveProperty("tsx");
  });

  it("has no minimum release age exclude", async () => {
    const workspace = await workspaceConfig();
    expect(workspace.minimumReleaseAgeExclude).toBeUndefined();
  });
});
