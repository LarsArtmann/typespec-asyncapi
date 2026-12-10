import { compileAsyncAPI } from "../utils/test-helpers.js";
import { compileAndValidateOrThrow } from "../utils/schema-validator.js";
import { inlineObject } from "../utils/type-guards.js";

interface ReportedDiagnostic {
  code?: string;
  message: string;
}

const events = (properties: string, after = ""): string => `
  namespace Demo;

  @channel("events")
  @publish
  op send(): Event;

  model Event {
    ${properties}
  }
  ${after}
`;

const unmapped = (diagnostics: readonly ReportedDiagnostic[]) =>
  diagnostics
    .filter((diagnostic) => diagnostic.code?.endsWith("unmapped-visibility"))
    .map((diagnostic) => diagnostic.message);

const NO_MAPPING =
  'has no JSON Schema mapping; only Lifecycle.Read (readOnly) and Lifecycle.Create or Lifecycle.Update (writeOnly) change the emitted schema.';

const eventProperties = async (
  properties: string,
  after = "",
): Promise<Record<string, unknown>> => {
  const { asyncApiDoc } = await compileAsyncAPI(events(properties, after));
  return inlineObject(
    inlineObject(asyncApiDoc.components.schemas.Event).properties,
  ) as Record<string, unknown>;
};

describe("@visibility values without a JSON Schema mapping", () => {
  it("reports one warning per unmapped lifecycle value", async () => {
    const { diagnostics } = await compileAsyncAPI(
      events(`
        @visibility(Lifecycle.Delete) doomed: string;
        @visibility(Lifecycle.Query) queried: string;
        @visibility(Lifecycle.Read) readable: string;
      `),
    );

    expect(unmapped(diagnostics)).toStrictEqual([
      '@visibility(Lifecycle.Delete) on property "doomed" ' + NO_MAPPING,
      '@visibility(Lifecycle.Query) on property "queried" ' + NO_MAPPING,
    ]);
  });

  it("reports every unmapped value of one decorator", async () => {
    const { diagnostics } = await compileAsyncAPI(
      events("@visibility(Lifecycle.Delete, Lifecycle.Query) both: string;"),
    );

    expect(unmapped(diagnostics)).toStrictEqual([
      '@visibility(Lifecycle.Delete) on property "both" ' + NO_MAPPING,
      '@visibility(Lifecycle.Query) on property "both" ' + NO_MAPPING,
    ]);
  });

  it("reports nothing for the values that map", async () => {
    const { diagnostics, asyncApiDoc } = await compileAsyncAPI(
      events(`
        @visibility(Lifecycle.Read) readable: string;
        @visibility(Lifecycle.Create) created: string;
        @visibility(Lifecycle.Read, Lifecycle.Create) both: string;
      `),
    );

    expect(unmapped(diagnostics)).toStrictEqual([]);
    const properties = inlineObject(
      inlineObject(asyncApiDoc.components.schemas.Event).properties,
    );
    expect(inlineObject(properties.readable).readOnly).toBe(true);
    expect(inlineObject(properties.created).writeOnly).toBe(true);
    expect(inlineObject(properties.both).readOnly).toBeUndefined();
    expect(inlineObject(properties.both).writeOnly).toBeUndefined();
  });

  it("reports nothing for a property without a visibility decorator", async () => {
    const { diagnostics } = await compileAsyncAPI(events("plain: string;"));

    expect(unmapped(diagnostics)).toStrictEqual([]);
  });

  it("warns once and keeps the mapped effect when both are present", async () => {
    const { diagnostics, asyncApiDoc } = await compileAsyncAPI(
      events(
        "@visibility(Lifecycle.Delete, Lifecycle.Read) readable: string;",
      ),
    );

    expect(unmapped(diagnostics)).toStrictEqual([
      '@visibility(Lifecycle.Delete) on property "readable" ' + NO_MAPPING,
    ]);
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

describe("@removeVisibility values without a JSON Schema mapping", () => {
  it("names the decorator for an unmapped value", async () => {
    const { diagnostics } = await compileAsyncAPI(
      events("@removeVisibility(Lifecycle.Delete) kept: string;"),
    );

    expect(unmapped(diagnostics)).toStrictEqual([
      '@removeVisibility(Lifecycle.Delete) on property "kept" ' + NO_MAPPING,
    ]);
  });

  it("reports nothing for a removed value with a mapping", async () => {
    const { diagnostics } = await compileAsyncAPI(
      events("@removeVisibility(Lifecycle.Read) secret: string;"),
    );

    expect(unmapped(diagnostics)).toStrictEqual([]);
    expect(
      inlineObject(await eventProperties("@removeVisibility(Lifecycle.Read) secret: string;")).secret,
    ).toMatchObject({ writeOnly: true });
  });
});

describe("@invisible", () => {
  it("reports the class and still emits the property without a marker", async () => {
    const { diagnostics } = await compileAsyncAPI(
      events("@invisible(Lifecycle) hidden: string;"),
    );

    expect(unmapped(diagnostics)).toStrictEqual([
      '@invisible(Lifecycle) on property "hidden" hides the property from every context of that class; JSON Schema cannot express this, so the property is emitted without a readOnly or writeOnly marker.',
    ]);
    const properties = await eventProperties("@invisible(Lifecycle) hidden: string;");
    expect(properties.hidden).toStrictEqual({ type: "string" });
  });
});

describe("where unmapped visibility is reported", () => {
  it("warns once for a decorator whose property is emitted twice", async () => {
    const { diagnostics } = await compileAsyncAPI(`
      namespace Demo;

      @channel("events")
      @publish
      op send(): Holder;

      alias Once = { @visibility(Lifecycle.Query) queried: string };
      model Holder {
        left: Once;
        right: Once;
      }
    `);

    expect(unmapped(diagnostics)).toHaveLength(1);
  });

  it("warns once for a property that a spread copies", async () => {
    const { diagnostics } = await compileAsyncAPI(
      events(
        "@visibility(Lifecycle.Delete) doomed: string;",
        "model Copied { ...Event }",
      ),
    );

    expect(unmapped(diagnostics)).toHaveLength(1);
  });

  it("warns for the values of a custom visibility class", async () => {
    const { diagnostics } = await compileAsyncAPI(
      events("@visibility(Tree.Leaf) leaf: string;", "enum Tree { Branch, Leaf }"),
    );

    expect(unmapped(diagnostics)).toStrictEqual([
      '@visibility(Tree.Leaf) on property "leaf" ' + NO_MAPPING,
    ]);
  });

  it("does not report visibility that @typespec/http sets programmatically", async () => {
    const { diagnostics } = await compileAsyncAPI(`
      import "@typespec/http";

      namespace Demo;

      @channel("events")
      @publish
      op send(): Filter;

      model Filter {
        @TypeSpec.Http.query term: string;
      }
    `);

    expect(unmapped(diagnostics)).toStrictEqual([]);
  });

  it("does not report a property that is not emitted", async () => {
    const { diagnostics, asyncApiDoc } = await compileAsyncAPI(`
      namespace Demo;

      @channel("events")
      @publish
      op send(data: { @visibility(Lifecycle.Delete) doomed: string }): void;
    `);

    expect(unmapped(diagnostics)).toStrictEqual([]);
    expect(JSON.stringify(asyncApiDoc)).not.toContain("doomed");
  });

  it("is suppressed on the property", async () => {
    const { diagnostics } = await compileAsyncAPI(
      events(`
        @visibility(Lifecycle.Delete)
        #suppress "unmapped-visibility"
        doomed: string;
      `),
    );

    expect(
      diagnostics.filter((diagnostic) => /suppress|unmapped-visibility/u.test(diagnostic.code ?? "")),
    ).toStrictEqual([]);
  });
});
