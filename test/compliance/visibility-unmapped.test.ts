import { compileAsyncAPI } from "../utils/test-helpers.js";
import { compileAndValidateOrThrow } from "../utils/schema-validator.js";
import { inlineObject } from "../utils/type-guards.js";

const events = (properties: string): string => `
  namespace Demo;

  @channel("events")
  @publish
  op send(): Event;

  model Event {
    ${properties}
  }
`;

const unmapped = (diagnostics: readonly { code?: string; message: string }[]) =>
  diagnostics
    .filter((diagnostic) => diagnostic.code?.endsWith("unmapped-visibility"))
    .map((diagnostic) => diagnostic.message);

describe("visibility values without a JSON Schema mapping", () => {
  it("reports one warning per unmapped lifecycle value", async () => {
    const { diagnostics } = await compileAsyncAPI(
      events(`
        @visibility(Lifecycle.Delete) doomed: string;
        @visibility(Lifecycle.Query) queried: string;
        @visibility(Lifecycle.Read) readable: string;
      `),
    );

    expect(unmapped(diagnostics)).toStrictEqual([
      '@visibility(Lifecycle.Delete) on property "doomed" has no JSON Schema mapping; only Lifecycle.Read (readOnly) and Lifecycle.Create or Lifecycle.Update (writeOnly) change the emitted schema.',
      '@visibility(Lifecycle.Query) on property "queried" has no JSON Schema mapping; only Lifecycle.Read (readOnly) and Lifecycle.Create or Lifecycle.Update (writeOnly) change the emitted schema.',
    ]);
  });

  it("reports nothing for the values that map", async () => {
    const { diagnostics, asyncApiDoc } = await compileAsyncAPI(
      events(`
        @visibility(Lifecycle.Read) readable: string;
        @visibility(Lifecycle.Create) created: string;
      `),
    );

    expect(unmapped(diagnostics)).toStrictEqual([]);
    const properties = inlineObject(
      inlineObject(asyncApiDoc.components.schemas.Event).properties,
    );
    expect(inlineObject(properties.readable).readOnly).toBe(true);
    expect(inlineObject(properties.created).writeOnly).toBe(true);
  });

  it("warns once and keeps the mapped effect when both are present", async () => {
    const { diagnostics, asyncApiDoc } = await compileAsyncAPI(
      events(
        "@visibility(Lifecycle.Delete, Lifecycle.Read) readable: string;",
      ),
    );

    expect(unmapped(diagnostics)).toHaveLength(1);
    const properties = inlineObject(
      inlineObject(asyncApiDoc.components.schemas.Event).properties,
    );
    expect(inlineObject(properties.readable).readOnly).toBe(true);
  });

  it("emits a document that still validates", async () => {
    const doc = await compileAndValidateOrThrow(
      events("@visibility(Lifecycle.Delete) doomed: string;"),
    );

    expect(doc.channels.events).toBeDefined();
  });
});
