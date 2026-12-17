/**
 * A union as the payload of a message
 *
 * A union whose variants all have a name is one message per variant (`Item |
 * null`). Any other union is one message whose payload is the schema of the
 * union, the same schema the union has as a property: `anyOf`, or `oneOf`
 * for a tagged union, an `enum` for string literals.
 * Before, a union with one named variant dropped the unnamed ones, and a
 * union of two anonymous models was written as an empty schema.
 */

import Ajv from "ajv";
import type { ParsedAsyncAPIDocument } from "../../src/domain/models/asyncapi-document.js";
import { inlineObject } from "../utils/type-guards.js";
import { compileAndValidateOrThrow } from "../utils/schema-validator.js";

const ONE_MESSAGE = {
  anonNull: "{ x: string } | null",
  tupleNull: "[string, int32] | null",
  literalNull: '"a" | null',
  numbers: "1 | 2 | null",
  anonAnon: "{ a: string } | { b: int32 }",
  tagged: '{ kind: "a", x: string } | { kind: "b", y: int32 }',
  anonNamed: "{ x: string } | Item",
  strings: '"a" | "b"',
} as const;

const SOURCE = `
  model Item { id: string }
  model Holder {
    ${Object.entries(ONE_MESSAGE)
      .map(([name, type]) => `${name}: ${type};`)
      .join("\n    ")}
    item: Item | null;
  }
  ${Object.entries(ONE_MESSAGE)
    .map(([name, type]) => `@channel("${name}") op ${name}(): ${type};`)
    .join("\n  ")}
  @channel("item-null") op itemNull(): Item | null;
  @channel("param") op withParam(message: { x: string } | null): void;
`;

function messageNamed(
  doc: ParsedAsyncAPIDocument,
  name: string,
): Record<string, unknown> {
  const messages = Object.values(doc.components?.messages ?? {});
  const named = messages.filter(
    (entry) => inlineObject(entry, "message").name === name,
  );
  expect(named).toHaveLength(1);
  return inlineObject(named[0], name);
}

function payloadOf(doc: ParsedAsyncAPIDocument, name: string): unknown {
  const { payload } = messageNamed(doc, name);
  expect(payload).toBeDefined();
  return payload;
}

function propertySchema(
  doc: ParsedAsyncAPIDocument,
  property: string,
): unknown {
  const { Holder } = doc.components?.schemas ?? {};
  expect(Holder).toBeDefined();
  const { properties } = Holder as { properties: Record<string, unknown> };
  expect(properties[property]).toBeDefined();
  return properties[property];
}

function accepts(schema: unknown, instance: unknown): boolean {
  if (typeof schema !== "object" || schema === null) {
    throw new Error("The payload is not a schema object");
  }
  const validate = new Ajv({ strict: false }).compile(schema);
  return validate(instance);
}

describe("a union as the payload of a message", () => {
  it("keeps every variant of a union with an unnamed one in one message", async () => {
    const doc = await compileAndValidateOrThrow(SOURCE);
    const single = ["anonNull", "tupleNull", "literalNull", "numbers"];
    for (const name of single) {
      const schema = payloadOf(doc, name) as { anyOf?: unknown[] };
      expect(Array.isArray(schema.anyOf)).toBe(true);
      expect(schema.anyOf).toHaveLength(name === "numbers" ? 3 : 2);
    }
    const anonAnon = payloadOf(doc, "anonAnon") as { oneOf?: unknown[] };
    expect(anonAnon.oneOf).toBeUndefined();

    const tagged = payloadOf(doc, "tagged") as { oneOf?: unknown[] };
    expect(Array.isArray(tagged.oneOf)).toBe(true);
    expect(tagged.oneOf).toHaveLength(2);
  });

  it("writes the same schema the union has as a property", async () => {
    const doc = await compileAndValidateOrThrow(SOURCE);
    for (const name of Object.keys(ONE_MESSAGE)) {
      expect(payloadOf(doc, name)).toStrictEqual(propertySchema(doc, name));
    }
  });

  it("accepts the values of each variant and nothing else", async () => {
    const doc = await compileAndValidateOrThrow(SOURCE);
    const anonNull = payloadOf(doc, "anonNull");
    expect(accepts(anonNull, { x: "ready" })).toBe(true);
    expect(accepts(anonNull, null)).toBe(true);
    expect(accepts(anonNull, "ready")).toBeFalsy();

    const anonAnon = payloadOf(doc, "anonAnon");
    expect(accepts(anonAnon, { a: "x" })).toBe(true);
    expect(accepts(anonAnon, { b: 2 })).toBe(true);
    expect(accepts(anonAnon, { a: "x", b: 2 })).toBe(true);
    expect(accepts(anonAnon, { a: 5 })).toBeFalsy();

    const tagged = payloadOf(doc, "tagged");
    expect(accepts(tagged, { kind: "a", x: "ready" })).toBe(true);
    expect(accepts(tagged, { kind: "b", y: 2 })).toBe(true);
    expect(accepts(tagged, { kind: "c" })).toBeFalsy();
    expect(accepts(tagged, { x: "ready" })).toBeFalsy();

    const tupleNull = payloadOf(doc, "tupleNull");
    expect(accepts(tupleNull, ["a", 1])).toBe(true);
    expect(accepts(tupleNull, null)).toBe(true);
    expect(accepts(tupleNull, [1, "a"])).toBeFalsy();

    const literalNull = payloadOf(doc, "literalNull");
    expect(accepts(literalNull, "a")).toBe(true);
    expect(accepts(literalNull, null)).toBe(true);
    expect(accepts(literalNull, "b")).toBeFalsy();
  });

  it("keeps an anonymous model beside a named one", async () => {
    const doc = await compileAndValidateOrThrow(SOURCE);
    expect(payloadOf(doc, "anonNamed")).toStrictEqual({
      anyOf: [
        {
          type: "object",
          properties: { x: { type: "string" } },
          required: ["x"],
        },
        { $ref: "#/components/schemas/Item" },
      ],
    });
  });

  it("writes a union of string literals as an enum", async () => {
    const doc = await compileAndValidateOrThrow(SOURCE);
    expect(payloadOf(doc, "strings")).toStrictEqual({
      type: "string",
      enum: ["a", "b"],
    });
  });

  it("still gives one message per variant when every variant is named", async () => {
    const doc = await compileAndValidateOrThrow(SOURCE);
    expect(messageNamed(doc, "Item").payload).toStrictEqual({
      $ref: "#/components/schemas/Item",
    });
    expect(messageNamed(doc, "itemNullNull").payload).toStrictEqual({
      type: "null",
    });
  });

  it("resolves a parameter the same way", async () => {
    const doc = await compileAndValidateOrThrow(SOURCE);
    expect(payloadOf(doc, "withParamMessage")).toStrictEqual(
      propertySchema(doc, "anonNull"),
    );
  });
});
