import { readFile } from "node:fs/promises";

import { importAsyncAPI } from "../../src/importer/convert.js";

const example = new URL("../../examples/imported-spec/", import.meta.url);

describe("the imported-spec example", () => {
  it("holds exactly the TypeSpec the Import CLI writes for its document", async () => {
    const document = await readFile(new URL("asyncapi.yaml", example), "utf8");
    const committed = await readFile(new URL("main.tsp", example), "utf8");

    const { source } = await importAsyncAPI(document);

    expect(source).toBe(committed);
  });

  it("documents the one warning of its import", async () => {
    const document = await readFile(new URL("asyncapi.yaml", example), "utf8");
    const readme = await readFile(new URL("README.md", example), "utf8");

    const { warnings } = await importAsyncAPI(document);

    expect(warnings).toHaveLength(1);
    const [warning] = warnings;
    const location = warning.pointer ? ` #${warning.pointer}` : "";
    expect(readme).toContain(
      `warning ${warning.code}${location}: ${warning.message}`,
    );
  });
});
