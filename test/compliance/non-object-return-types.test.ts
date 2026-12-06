/**
 * Operation return types that are not declared schemas get an inline payload
 * (issue #311).
 *
 * A declared model keeps its `$ref`; an array, scalar, record or tuple is
 * emitted inline and keyed by the operation; `void` carries no payload.
 */

import { danglingRefs } from "../utils/ref-integrity.js";
import { compileAndValidateOrThrow } from "../utils/schema-validator.js";
import { inlineObject } from "../utils/type-guards.js";

const inlineShapes = [
  [
    "an array of a model",
    "Item[]",
    { items: { $ref: "#/components/schemas/Item" }, type: "array" },
  ],
  ["a scalar", "string", { type: "string" }],
  [
    "an array of scalars",
    "string[]",
    { items: { type: "string" }, type: "array" },
  ],
  [
    "a record",
    "Record<string>",
    { additionalProperties: { type: "string" }, type: "object" },
  ],
  [
    "a tuple",
    "[string, int32]",
    {
      items: [{ type: "string" }, { format: "int32", type: "integer" }],
      type: "array",
    },
  ],
  ["bytes", "bytes", { format: "byte", type: "string" }],
] as const;

describe.each(inlineShapes)(
  "operation returning %s",
  (_label, returnType, payload) => {
    it("emits the payload inline, keyed by the operation", async () => {
      const doc = await compileAndValidateOrThrow(`
      namespace Demo;

      model Item {
        id: string;
      }

      @channel("c")
      @publish
      op send(): ${returnType};
    `);

      const message = inlineObject(doc.components.messages.send, "send");
      expect(message.payload).toStrictEqual(payload);
      expect(danglingRefs(doc)).toStrictEqual([]);
    });
  },
);

describe("operation returning void", () => {
  it("emits a message without a payload", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Demo;

      @channel("c")
      @publish
      op ping(): void;
    `);

    const message = inlineObject(doc.components.messages.ping, "ping");
    expect(message).not.toHaveProperty("payload");
    expect(danglingRefs(doc)).toStrictEqual([]);
  });
});

describe("two operations on one channel returning different arrays", () => {
  it("gives each inline message its own key and payload", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Demo;

      model Item {
        id: string;
      }

      model User {
        name: string;
      }

      @channel("c")
      @publish
      op sendItems(): Item[];

      @channel("c")
      @publish
      op sendUsers(): User[];
    `);

    const items = inlineObject(doc.components.messages.sendItems, "sendItems");
    const users = inlineObject(doc.components.messages.sendUsers, "sendUsers");
    expect(items.payload).toStrictEqual({
      items: { $ref: "#/components/schemas/Item" },
      type: "array",
    });
    expect(users.payload).toStrictEqual({
      items: { $ref: "#/components/schemas/User" },
      type: "array",
    });
    expect(danglingRefs(doc)).toStrictEqual([]);
  });
});

describe("operation returning a model or a scalar", () => {
  it("keeps the model key and keys the inline message by operation and type", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Demo;

      model Item {
        id: string;
      }

      @channel("c")
      @publish
      op sendUnion(): Item | string;
    `);

    expect(Object.keys(doc.components.messages).toSorted()).toStrictEqual([
      "Item",
      "sendUnionString",
    ]);
    expect(
      inlineObject(doc.components.messages.sendUnionString, "sendUnionString")
        .payload,
    ).toStrictEqual({ type: "string" });
  });
});
