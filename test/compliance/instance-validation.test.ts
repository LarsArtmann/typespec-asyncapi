/**
 * Instance Validation: Intrinsic and Nullable Payloads
 *
 * Validates instance data against the schemas the emitter writes for
 * intrinsic and nullable payloads. The values a type allows must pass, and
 * the values it excludes must fail: a schema that rejects everything (a
 * numeric enum typed as a string) or that accepts the wrong shape (an array
 * written as a map) is a contract bug that validating the document alone
 * cannot see.
 */

import Ajv from "ajv";
import type { ParsedAsyncAPIDocument } from "../../src/domain/models/asyncapi-document.js";
import { inlineObject } from "../utils/type-guards.js";
import { compileAndValidateOrThrow } from "../utils/schema-validator.js";

function isSchemaObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function accepts(schema: unknown, instance: unknown): boolean {
  if (!isSchemaObject(schema)) {
    throw new Error("The payload is not a schema object");
  }
  const validate = new Ajv({ strict: false }).compile(schema);
  return validate(instance);
}

function onlyMessage(doc: ParsedAsyncAPIDocument): Record<string, unknown> {
  const messages = Object.values(doc.components?.messages ?? {});
  expect(messages).toHaveLength(1);
  return inlineObject(messages[0], "the only message");
}

function payloadOfOnlyMessage(doc: ParsedAsyncAPIDocument): unknown {
  const { payload } = onlyMessage(doc);
  if (payload === undefined) {
    throw new Error("The message carries no payload");
  }
  return payload;
}

function schemaNamed(doc: ParsedAsyncAPIDocument, name: string): unknown {
  const schema = doc.components?.schemas?.[name];
  expect(schema).toBeDefined();
  return schema;
}

function propertySchema(
  doc: ParsedAsyncAPIDocument,
  model: string,
  property: string,
): unknown {
  const schema = schemaNamed(doc, model);
  if (!isSchemaObject(schema) || !isSchemaObject(schema.properties)) {
    throw new Error(`${model} has no properties`);
  }
  const nested = schema.properties[property];
  expect(nested, `${model}.${property}`).toBeDefined();
  return nested;
}

async function readingWith(propertyType: string): Promise<unknown> {
  const doc = await compileAndValidateOrThrow(`
    model Reading { value: ${propertyType} }
    @channel("c") op send(): Reading;
  `);
  return propertySchema(doc, "Reading", "value");
}

describe("instance validation of intrinsic and nullable payloads", () => {
  it("a nullable scalar accepts null and its own type only", async () => {
    const schema = await readingWith("string | null");
    expect(accepts(schema, null)).toBe(true);
    expect(accepts(schema, "ready")).toBe(true);
    expect(accepts(schema, 5)).toBeFalsy();
    expect(accepts(schema, {})).toBeFalsy();
  });

  it("null accepts null only", async () => {
    const schema = await readingWith("null");
    expect(accepts(schema, null)).toBe(true);
    expect(accepts(schema, "null")).toBeFalsy();
    expect(accepts(schema, 0)).toBeFalsy();
  });

  it("unknown accepts every value", async () => {
    const schema = await readingWith("unknown");
    for (const instance of [5, null, "x", {}, [], { a: [1] }]) {
      expect(accepts(schema, instance), `${JSON.stringify(instance)}`).toBe(
        true,
      );
    }
  });

  it("a nullable array accepts an array and null, not a map", async () => {
    const schema = await readingWith("string[] | null");
    expect(accepts(schema, ["a", "b"])).toBe(true);
    expect(accepts(schema, null)).toBe(true);
    expect(accepts(schema, { a: "b" })).toBeFalsy();
    expect(accepts(schema, "a")).toBeFalsy();
  });

  it("a nullable record accepts a map and null, not an array", async () => {
    const schema = await readingWith("Record<string> | null");
    expect(accepts(schema, { a: "b" })).toBe(true);
    expect(accepts(schema, null)).toBe(true);
    expect(accepts(schema, ["a"])).toBeFalsy();
    expect(accepts(schema, { a: 5 })).toBeFalsy();
  });

  it("a nullable tuple keeps its positions", async () => {
    const schema = await readingWith("[string, int32] | null");
    expect(accepts(schema, ["a", 1])).toBe(true);
    expect(accepts(schema, null)).toBe(true);
    expect(accepts(schema, [1, "a"])).toBeFalsy();
  });

  it("a numeric enum accepts its numbers and rejects their string form", async () => {
    const doc = await compileAndValidateOrThrow(`
      enum Level { one: 1, two: 2 }
      model Reading { level: Level }
      @channel("c") op send(): Reading;
    `);
    const schema = schemaNamed(doc, "Level");
    expect(accepts(schema, 1)).toBe(true);
    expect(accepts(schema, 2)).toBe(true);
    expect(accepts(schema, 3)).toBeFalsy();
    expect(accepts(schema, "1")).toBeFalsy();
  });

  it("a string enum accepts its names only", async () => {
    const doc = await compileAndValidateOrThrow(`
      enum Color { red, blue }
      model Reading { color: Color }
      @channel("c") op send(): Reading;
    `);
    const schema = schemaNamed(doc, "Color");
    expect(accepts(schema, "red")).toBe(true);
    expect(accepts(schema, "green")).toBeFalsy();
    expect(accepts(schema, 0)).toBeFalsy();
  });

  it("void carries no payload and never an unconstrained one", async () => {
    const voidDoc = await compileAndValidateOrThrow(
      `@channel("c") op ping(): void;`,
    );
    expect(onlyMessage(voidDoc)).not.toHaveProperty("payload");

    const neverDoc = await compileAndValidateOrThrow(
      `@channel("c") op fail(): never;`,
    );
    const schema = payloadOfOnlyMessage(neverDoc);
    for (const instance of [1, null, {}, "x"]) {
      expect(accepts(schema, instance), `${JSON.stringify(instance)}`).toBe(
        true,
      );
    }
  });
});
