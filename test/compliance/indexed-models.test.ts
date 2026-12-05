/**
 * AsyncAPI 3.1.0 Spec Compliance: Models with an Indexer
 *
 * A model with an indexer (`model Node { ...Record<Node>; }`) is declared
 * under its name like any other model, so references to it are `$ref`s,
 * including self-references and references from a declaration still in
 * progress. Stdlib `Record<T>` instantiations stay inline.
 */

import type {
  JsonSchema,
  ParsedAsyncAPIDocument,
} from "../../src/domain/models/asyncapi-document.js";
import { inlineObject } from "../utils/type-guards.js";
import { compileAndValidateOrThrow } from "../utils/schema-validator.js";

function schemaOf(doc: ParsedAsyncAPIDocument): Record<string, JsonSchema> {
  return doc.components!.schemas!;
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
});
