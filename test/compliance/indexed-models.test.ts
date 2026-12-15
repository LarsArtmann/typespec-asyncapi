/**
 * AsyncAPI 3.1.0 Spec Compliance: Models with an Indexer
 *
 * A model with an indexer (`model Node { ...Record<Node>; }`) is declared
 * under its name like any other model, so references to it are `$ref`s,
 * including self-references and references from a declaration still in
 * progress. Stdlib `Record<T>` instantiations stay inline.
 */

import Ajv from "ajv";
import type {
  JsonSchema,
  ParsedAsyncAPIDocument,
} from "../../src/domain/models/asyncapi-document.js";
import { danglingRefs } from "../utils/ref-integrity.js";
import { inlineObject } from "../utils/type-guards.js";
import { compileAsyncAPIWithoutErrors } from "../utils/test-helpers.js";
import { compileAndValidateOrThrow } from "../utils/schema-validator.js";

function schemaOf(doc: ParsedAsyncAPIDocument): Record<string, JsonSchema> {
  return doc.components!.schemas!;
}

function accepts(
  schemas: Record<string, JsonSchema>,
  schema: JsonSchema | undefined,
  instance: unknown,
): boolean {
  const validate = new Ajv({ strict: false }).compile({
    components: { schemas: structuredClone(schemas) },
    ...structuredClone(schema ?? {}),
  });
  return validate(structuredClone(instance));
}

async function compileNullablePair(
  type: string,
  declarations = "",
): Promise<{
  plain: JsonSchema | undefined;
  nullable: JsonSchema | undefined;
}> {
  const doc = await compileAndValidateOrThrow(`
    namespace Test;
    ${declarations}
    model Holder {
      plain: ${type};
      nullable: ${type} | null;
    }
    op send(): Holder;
  `);
  const { plain, nullable } = schemaOf(doc).Holder.properties ?? {};
  return { plain, nullable };
}

async function compileArrayBase(): Promise<ParsedAsyncAPIDocument> {
  return compileAndValidateOrThrow(`
    namespace Test;
    model Item { a: string; }
    model Ext<T> extends Array<T> {}
    model ExtNamed extends Array<Item> {}
    model Ext2<T> extends Ext<T> {}
    model Holder {
      array: Item[];
      anon: { a: string }[];
      ext: Ext<Item>;
      named: ExtNamed;
      chain: Ext2<Item>;
      unspeak: Ext<{ a: string }>;
      nullable: Ext<Item> | null;
    }
    op send(): Holder;
  `);
}

describe("spec Compliance: Models with an Indexer", () => {
  it("references itself from its own indexer", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Test;
      model Node { name: string; ...Record<Node>; }
      op send(): Node;
    `);

    expect(schemaOf(doc).Node).toStrictEqual({
      additionalProperties: { $ref: "#/components/schemas/Node" },
      properties: { name: { type: "string" } },
      required: ["name"],
      type: "object",
    });
  });

  it("references the other model in a mutually recursive pair", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Test;
      model A { ...Record<B>; }
      model B { ...Record<A>; }
      op send(): A;
    `);

    expect(schemaOf(doc).A.additionalProperties).toStrictEqual({
      $ref: "#/components/schemas/B",
    });
    expect(schemaOf(doc).B.additionalProperties).toStrictEqual({
      $ref: "#/components/schemas/A",
    });
  });

  it("references an indexed base model through allOf", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Test;
      model Node { name: string; ...Record<string>; }
      model Sub extends Node {}
      op send(): Sub;
    `);

    expect(schemaOf(doc).Sub).toStrictEqual({
      allOf: [{ $ref: "#/components/schemas/Node" }],
      properties: {},
      type: "object",
    });
  });

  it("names an indexed model used as a template argument", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Test;
      model Page<T> { items: T[]; }
      model Node { name: string; ...Record<Node>; }
      model Holder { page: Page<Node>; }
      op send(): Holder;
    `);

    expect(schemaOf(doc).Holder.properties?.page).toStrictEqual({
      $ref: "#/components/schemas/PageNode",
    });
    expect(schemaOf(doc).PageNode.properties?.items).toStrictEqual({
      items: { $ref: "#/components/schemas/Node" },
      type: "array",
    });
  });

  it("names an indexed model that takes a Record argument", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Test;
      model Page<T> { items: T[]; }
      model Holder { page: Page<Record<string>>; }
      op send(): Holder;
    `);

    expect(schemaOf(doc).Holder.properties?.page).toStrictEqual({
      $ref: "#/components/schemas/PageRecordString",
    });
    expect(schemaOf(doc).PageRecordString.properties?.items).toStrictEqual({
      items: { additionalProperties: { type: "string" }, type: "object" },
      type: "array",
    });
  });

  it("declares an indexed instantiation whose indexer references itself", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Test;
      model Tree<T> { ...Record<Tree<T>>; }
      op send(): Tree<int32>;
    `);

    expect(schemaOf(doc).TreeInt32).toStrictEqual({
      additionalProperties: { $ref: "#/components/schemas/TreeInt32" },
      properties: {},
      type: "object",
    });
    const message = inlineObject(doc.components!.messages!.TreeInt32);
    expect(message.payload).toStrictEqual({
      $ref: "#/components/schemas/TreeInt32",
    });
  });

  it("declares an indexed instantiation under its argument-derived name", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Test;
      model StringMap<T> { ...Record<T>; }
      model Holder { map: StringMap<int32>; }
      op send(): StringMap<string>;
    `);
    const schemas = schemaOf(doc);

    expect(schemas.Holder.properties?.map).toStrictEqual({
      $ref: "#/components/schemas/StringMapInt32",
    });
    expect(schemas.StringMapInt32).toStrictEqual({
      additionalProperties: { format: "int32", type: "integer" },
      properties: {},
      type: "object",
    });
    expect(schemas.StringMapString.additionalProperties).toStrictEqual({
      type: "string",
    });
    const message = inlineObject(doc.components!.messages!.StringMapString);
    expect(message.payload).toStrictEqual({
      $ref: "#/components/schemas/StringMapString",
    });
    expect(schemas.StringMap).toBeUndefined();
  });

  it("declares a model that is an array under its name", async () => {
    const doc = await compileAndValidateOrThrow(`
      model Reading is string[];
      model Box { readings: Reading }

      @channel("events")
      op publishReading(): Reading;
    `);
    const schemas = schemaOf(doc);
    expect(schemas.Reading).toStrictEqual({
      items: { type: "string" },
      type: "array",
    });
    expect(schemas.Box).toStrictEqual({
      properties: { readings: { $ref: "#/components/schemas/Reading" } },
      required: ["readings"],
      type: "object",
    });
    const message = inlineObject(doc.components!.messages!.Reading, "Reading");
    expect(message.payload).toStrictEqual({
      $ref: "#/components/schemas/Reading",
    });
    expect(danglingRefs(doc)).toStrictEqual([]);
    expect(accepts(schemas, schemas.Reading, ["a", "b"])).toBe(true);
    expect(accepts(schemas, schemas.Reading, "a")).toBeFalsy();
  });

  it("keeps the indexer of a base that has no declaration", async () => {
    const doc = await compileAndValidateOrThrow(`
      model Lookup<T> { name: string; ...Record<T> }
      model Sub extends Lookup<{ a: string }> {}
    `);
    const schemas = schemaOf(doc);
    expect(Object.keys(schemas)).toStrictEqual(["Sub"]);
    expect(schemas.Sub).toStrictEqual({
      type: "object",
      properties: {},
      allOf: [
        {
          type: "object",
          properties: { name: { type: "string" } },
          required: ["name"],
          additionalProperties: {
            type: "object",
            properties: { a: { type: "string" } },
            required: ["a"],
          },
        },
      ],
    });
    expect(accepts(schemas, schemas.Sub, { name: "n", any: { a: "x" } })).toBe(
      true,
    );
    expect(
      accepts(schemas, schemas.Sub, { name: "n", any: "not an object" }),
    ).toBeFalsy();
    expect(accepts(schemas, schemas.Sub, { any: { a: "x" } })).toBeFalsy();
  });

  it("keeps stdlib Record instantiations inline", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Test;
      model Holder { tags: Record<string>; counts: Record<int32>; }
      op send(): Holder;
    `);
    const schemas = schemaOf(doc);

    expect(Object.keys(schemas)).toStrictEqual(["Holder"]);
    expect(schemas.Holder.properties?.tags).toStrictEqual({
      additionalProperties: { type: "string" },
      type: "object",
    });
    expect(schemas.Holder.properties?.counts).toStrictEqual({
      additionalProperties: { format: "int32", type: "integer" },
      type: "object",
    });
  });

  it("keeps the indexer of an instantiation with no declarable name", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Test;
      model Lookup<T> { name: string; ...Record<T[]>; }
      model Holder { lookup: Lookup<{ a: string }>; }
      op send(): Holder;
    `);

    expect(schemaOf(doc).Holder.properties?.lookup).toStrictEqual({
      additionalProperties: {
        items: {
          properties: { a: { type: "string" } },
          required: ["a"],
          type: "object",
        },
        type: "array",
      },
      properties: { name: { type: "string" } },
      required: ["name"],
      type: "object",
    });
  });

  describe("in a nullable property", () => {
    it("emits a nullable array of strings as the array beside null", async () => {
      const doc = await compileAndValidateOrThrow(`
        namespace Test;
        model Holder { tags: string[] | null; }
        op send(): Holder;
      `);

      expect(schemaOf(doc).Holder.properties?.tags).toStrictEqual({
        anyOf: [{ items: { type: "string" }, type: "array" }, { type: "null" }],
      });
    });

    it("emits a nullable array of models as the array beside null", async () => {
      const doc = await compileAndValidateOrThrow(`
        namespace Test;
        model Item { sku: string; }
        model Holder { items: Item[] | null; }
        op send(): Holder;
      `);

      expect(schemaOf(doc).Holder.properties?.items).toStrictEqual({
        anyOf: [
          { items: { $ref: "#/components/schemas/Item" }, type: "array" },
          { type: "null" },
        ],
      });
    });

    it("emits a nullable array of enums as the array beside null", async () => {
      const doc = await compileAndValidateOrThrow(`
        namespace Test;
        enum Status { active, retired }
        model Holder { statuses: Status[] | null; }
        op send(): Holder;
      `);

      expect(schemaOf(doc).Holder.properties?.statuses).toStrictEqual({
        anyOf: [
          { items: { $ref: "#/components/schemas/Status" }, type: "array" },
          { type: "null" },
        ],
      });
    });

    it("emits a nullable array of literals as the array beside null", async () => {
      const doc = await compileAndValidateOrThrow(`
        namespace Test;
        model Holder { tags: ("a" | "b")[] | null; }
        op send(): Holder;
      `);

      expect(schemaOf(doc).Holder.properties?.tags).toStrictEqual({
        anyOf: [
          { items: { enum: ["a", "b"], type: "string" }, type: "array" },
          { type: "null" },
        ],
      });
    });

    it("emits a nullable int32 array exactly like the array plus null", async () => {
      const { plain, nullable } = await compileNullablePair("int32[]");

      expect(nullable).toStrictEqual({ anyOf: [plain, { type: "null" }] });
    });

    it("emits a nullable tuple exactly like the tuple plus null", async () => {
      const { plain, nullable } = await compileNullablePair("[string, int32]");

      expect(nullable).toStrictEqual({ anyOf: [plain, { type: "null" }] });
      expect(nullable).toStrictEqual({
        anyOf: [
          {
            items: [{ type: "string" }, { format: "int32", type: "integer" }],
            type: "array",
          },
          { type: "null" },
        ],
      });
    });

    it("emits a nullable Record exactly like the Record plus null", async () => {
      const { plain, nullable } = await compileNullablePair("Record<string>");

      expect(nullable).toStrictEqual({ anyOf: [plain, { type: "null" }] });
      expect(nullable).toStrictEqual({
        anyOf: [
          { additionalProperties: { type: "string" }, type: "object" },
          { type: "null" },
        ],
      });
    });

    it("emits a nullable anonymous model exactly like the model plus null", async () => {
      const { plain, nullable } = await compileNullablePair("{ a: string }");

      expect(nullable).toStrictEqual({ anyOf: [plain, { type: "null" }] });
      expect(nullable).toStrictEqual({
        anyOf: [
          {
            properties: { a: { type: "string" } },
            required: ["a"],
            type: "object",
          },
          { type: "null" },
        ],
      });
    });

    it("emits a nullable anonymous model with an optional property like the model plus null", async () => {
      const { plain, nullable } = await compileNullablePair(
        "{ a: string, b?: int32 }",
      );

      expect(nullable).toStrictEqual({ anyOf: [plain, { type: "null" }] });
      expect(nullable).toStrictEqual({
        anyOf: [
          {
            properties: {
              a: { type: "string" },
              b: { format: "int32", type: "integer" },
            },
            required: ["a"],
            type: "object",
          },
          { type: "null" },
        ],
      });
    });

    it("emits a nullable instantiation with no declarable name like the instantiation plus null", async () => {
      const { plain, nullable } = await compileNullablePair(
        "Lookup<{ a: string }>",
        "model Lookup<T> { name: string; ...Record<T>; }",
      );

      expect(nullable).toStrictEqual({ anyOf: [plain, { type: "null" }] });
      expect(nullable).toStrictEqual({
        anyOf: [
          {
            additionalProperties: {
              properties: { a: { type: "string" } },
              required: ["a"],
              type: "object",
            },
            properties: { name: { type: "string" } },
            required: ["name"],
            type: "object",
          },
          { type: "null" },
        ],
      });
    });

    it("serializes nullable scalar unions without YAML anchors and aliases", async () => {
      const result = await compileAsyncAPIWithoutErrors(`
        namespace Test;
        model Holder { s: string | null; i: int32 | null; again: string | null; }
        op send(): Holder;
      `);
      const output = result.allOutputFiles.get("asyncapi.yaml") ?? "";

      expect(output).not.toMatch(/[*&]a\d+/u);
      expect(output.match(/type: "null"/gu)).toHaveLength(3);
    });
  });

  describe("that extends an array", () => {
    it("emits a model that extends an array as that array", async () => {
      const schemas = schemaOf(await compileArrayBase());
      const { array, anon, ext, unspeak, nullable } =
        schemas.Holder.properties ?? {};

      expect(array).toStrictEqual({
        items: { $ref: "#/components/schemas/Item" },
        type: "array",
      });
      expect(ext).toStrictEqual({ $ref: "#/components/schemas/ExtItem" });
      expect(schemas.ExtItem).toStrictEqual(array);
      expect(schemas.ExtNamed).toStrictEqual(array);
      expect(schemas.Ext2Item).toStrictEqual(array);
      expect(unspeak).toStrictEqual(anon);
      expect(nullable).toStrictEqual({ anyOf: [ext, { type: "null" }] });
    });

    it("validates a model that extends an array like the array", async () => {
      const schemas = schemaOf(await compileArrayBase());
      const accepted: unknown[] = [[{ a: "x" }], [{ a: "x" }, { a: "y" }], []];
      const rejected: unknown[] = ["x", {}, [{}], [{ a: 1 }]];
      for (const name of ["ExtItem", "ExtNamed", "Ext2Item"]) {
        const schema = schemas[name];
        for (const instance of accepted) {
          expect(
            accepts(schemas, schema, instance),
            `${name} must accept ${JSON.stringify(instance)}`,
          ).toBe(true);
        }
        for (const instance of rejected) {
          expect(
            accepts(schemas, schema, instance),
            `${name} must reject ${JSON.stringify(instance)}`,
          ).toBeFalsy();
        }
      }
    });

    it("validates an array base with no declarable name like the array", async () => {
      const schemas = schemaOf(await compileArrayBase());
      const { unspeak } = schemas.Holder.properties ?? {};

      expect(accepts(schemas, unspeak, [{ a: "x" }])).toBe(true);
      expect(accepts(schemas, unspeak, "x")).toBeFalsy();
      expect(accepts(schemas, unspeak, {})).toBeFalsy();
      expect(accepts(schemas, unspeak, [{}])).toBeFalsy();
    });
  });
});
