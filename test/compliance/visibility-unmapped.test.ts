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

/** The `default` message of `unmapped-visibility` for one decorator value. */
const noMapping = (decorator: string, property: string): string =>
  `${decorator} on property "${property}" has no JSON Schema mapping; only Lifecycle.Read (readOnly) and Lifecycle.Create or Lifecycle.Update (writeOnly) change the emitted schema.`;

const HIDDEN =
  '@invisible(Lifecycle) on property "hidden" hides the property from every context of that class; JSON Schema cannot express this, so the property is emitted without a readOnly or writeOnly marker.';

/** The emitted property schemas of `Event`, keyed by property name. */
const eventProperties = async (
  properties: string,
): Promise<Record<string, unknown>> => {
  const { asyncApiDoc } = await compileAsyncAPI(events(properties));
  const schema = inlineObject(asyncApiDoc.components.schemas.Event);
  return inlineObject(schema.properties) as Record<string, unknown>;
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
      noMapping("@visibility(Lifecycle.Delete)", "doomed"),
      noMapping("@visibility(Lifecycle.Query)", "queried"),
    ]);
  });

  it("reports every unmapped value of one decorator", async () => {
    const { diagnostics } = await compileAsyncAPI(
      events("@visibility(Lifecycle.Delete, Lifecycle.Query) both: string;"),
    );

    expect(unmapped(diagnostics)).toStrictEqual([
      noMapping("@visibility(Lifecycle.Delete)", "both"),
      noMapping("@visibility(Lifecycle.Query)", "both"),
    ]);
  });

  it("reports nothing for the values that map", async () => {
    const { diagnostics } = await compileAsyncAPI(
      events(`
        @visibility(Lifecycle.Read) readable: string;
        @visibility(Lifecycle.Create) created: string;
        @visibility(Lifecycle.Read, Lifecycle.Create) both: string;
      `),
    );

    expect(unmapped(diagnostics)).toStrictEqual([]);
    const readable = await eventProperties(
      "@visibility(Lifecycle.Read) readable: string;",
    );
    const created = await eventProperties(
      "@visibility(Lifecycle.Create) created: string;",
    );
    const both = await eventProperties(
      "@visibility(Lifecycle.Read, Lifecycle.Create) both: string;",
    );
    expect(readable.readable).toMatchObject({ readOnly: true });
    expect(created.created).toMatchObject({ writeOnly: true });
    expect(both.both).not.toHaveProperty("readOnly");
    expect(both.both).not.toHaveProperty("writeOnly");
  });

  it("reports nothing for a property without a visibility decorator", async () => {
    const { diagnostics } = await compileAsyncAPI(events("plain: string;"));

    expect(unmapped(diagnostics)).toStrictEqual([]);
  });

  it("warns once and keeps the mapped effect when both are present", async () => {
    const { diagnostics } = await compileAsyncAPI(
      events("@visibility(Lifecycle.Delete, Lifecycle.Read) readable: string;"),
    );

    expect(unmapped(diagnostics)).toStrictEqual([
      noMapping("@visibility(Lifecycle.Delete)", "readable"),
    ]);
    const properties = await eventProperties(
      "@visibility(Lifecycle.Delete, Lifecycle.Read) readable: string;",
    );
    expect(properties.readable).toMatchObject({ readOnly: true });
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
      noMapping("@removeVisibility(Lifecycle.Delete)", "kept"),
    ]);
  });

  it("reports nothing for a removed value with a mapping", async () => {
    const source = "@removeVisibility(Lifecycle.Read) secret: string;";
    const { diagnostics } = await compileAsyncAPI(events(source));

    expect(unmapped(diagnostics)).toStrictEqual([]);
    const properties = await eventProperties(source);
    expect(properties.secret).toMatchObject({ writeOnly: true });
  });
});

describe("@invisible", () => {
  it("reports the class and still emits the property without a marker", async () => {
    const source = "@invisible(Lifecycle) hidden: string;";
    const { diagnostics } = await compileAsyncAPI(events(source));

    expect(unmapped(diagnostics)).toStrictEqual([HIDDEN]);
    const properties = await eventProperties(source);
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
      events(
        "@visibility(Tree.Leaf) leaf: string;",
        "enum Tree { Branch, Leaf }",
      ),
    );

    expect(unmapped(diagnostics)).toStrictEqual([
      noMapping("@visibility(Tree.Leaf)", "leaf"),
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
      op send(): Event;

      model Event {
        id: string;
      }

      model Unused<T> {
        @visibility(Lifecycle.Delete) doomed: string;
      }
    `);

    expect(unmapped(diagnostics)).toStrictEqual([]);
    expect(JSON.stringify(asyncApiDoc)).not.toContain("doomed");
  });

  it("reports the property of an operation parameter, which is its message", async () => {
    const { diagnostics, asyncApiDoc } = await compileAsyncAPI(`
      namespace Demo;

      @channel("events")
      @publish
      op send(data: { @visibility(Lifecycle.Delete) doomed: string }): void;
    `);

    expect(unmapped(diagnostics)).toStrictEqual([
      noMapping("@visibility(Lifecycle.Delete)", "doomed"),
    ]);
    expect(JSON.stringify(asyncApiDoc)).toContain("doomed");
  });

  it("is suppressed on the property with the library-prefixed code", async () => {
    const { diagnostics } = await compileAsyncAPI(
      events(`
        @visibility(Lifecycle.Delete)
        #suppress "@lars-artmann/typespec-asyncapi/unmapped-visibility" "intentional"
        doomed: string;
      `),
    );

    expect(unmapped(diagnostics)).toStrictEqual([]);
  });
});
