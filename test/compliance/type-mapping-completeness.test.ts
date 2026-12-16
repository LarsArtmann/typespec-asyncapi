/**
 * Comprehensive Type Mapping: All TypeSpec Scalar Types → JSON Schema
 *
 * Every scalar type in the TypeSpec standard library is compiled through the
 * emitter and the resulting JSON Schema type+format is asserted.
 * Also covers tuple types, literal types, and all-optional models.
 */

import Ajv from "ajv";
import { asJsonSchema, inlineObject } from "../utils/type-guards.js";
import { compileAndValidateOrThrow } from "../utils/schema-validator.js";
import type {
  ParsedAsyncAPIDocument,
  JsonSchema,
} from "../../src/domain/models/asyncapi-document.js";

function getSchema(doc: ParsedAsyncAPIDocument, name: string): JsonSchema {
  return doc.components!.schemas![name];
}

function getProp(
  doc: ParsedAsyncAPIDocument,
  model: string,
  field: string,
): JsonSchema {
  return getSchema(doc, model).properties![field];
}

async function compileField(field: string, type: string): Promise<JsonSchema> {
  const doc = await compileAndValidateOrThrow(`
    namespace Test;
    model Event {
      ${field}: ${type};
    }
    @channel("events")
    op publish(): Event;
  `);
  return getProp(doc, "Event", field);
}

async function compileEnumSchema(declarations: string): Promise<JsonSchema> {
  const doc = await compileAndValidateOrThrow(`
    namespace Test;
    ${declarations}
    model Event {
      level: Level;
    }
    @channel("events")
    op publish(): Event;
  `);
  return getSchema(doc, "Level");
}

async function compileStatusField(type: string): Promise<JsonSchema> {
  const doc = await compileAndValidateOrThrow(`
    namespace Test;
    enum Status { active, retired, code: 7 }
    model Event {
      val: ${type};
    }
    @channel("events")
    op publish(): Event;
  `);
  return getProp(doc, "Event", "val");
}

describe("comprehensive type mapping through compilation", () => {
  describe("integer types", () => {
    it("maps int8 to integer with format", async () => {
      const s = await compileField("val", "int8");
      expect(s.type).toBe("integer");
      expect(s.format).toBe("int8");
    });

    it("maps int16 to integer with format", async () => {
      const s = await compileField("val", "int16");
      expect(s.type).toBe("integer");
      expect(s.format).toBe("int16");
    });

    it("maps int32 to integer with format", async () => {
      const s = await compileField("val", "int32");
      expect(s.type).toBe("integer");
      expect(s.format).toBe("int32");
    });

    it("maps int64 to integer with format", async () => {
      const s = await compileField("val", "int64");
      expect(s.type).toBe("integer");
      expect(s.format).toBe("int64");
    });

    it("maps uint8 to integer with format", async () => {
      const s = await compileField("val", "uint8");
      expect(s.type).toBe("integer");
      expect(s.format).toBe("uint8");
    });

    it("maps uint16 to integer with format", async () => {
      const s = await compileField("val", "uint16");
      expect(s.type).toBe("integer");
      expect(s.format).toBe("uint16");
    });

    it("maps uint32 to integer with format", async () => {
      const s = await compileField("val", "uint32");
      expect(s.type).toBe("integer");
      expect(s.format).toBe("uint32");
    });

    it("maps uint64 to integer with format", async () => {
      const s = await compileField("val", "uint64");
      expect(s.type).toBe("integer");
      expect(s.format).toBe("uint64");
    });

    it("maps safeint to integer with format", async () => {
      const s = await compileField("val", "safeint");
      expect(s.type).toBe("integer");
      expect(s.format).toBe("safeint");
    });
  });

  describe("floating point types", () => {
    it("maps float32 to number with float format", async () => {
      const s = await compileField("val", "float32");
      expect(s.type).toBe("number");
      expect(s.format).toBe("float");
    });

    it("maps float64 to number with double format", async () => {
      const s = await compileField("val", "float64");
      expect(s.type).toBe("number");
      expect(s.format).toBe("double");
    });
  });

  describe("decimal types", () => {
    it("maps decimal to string with decimal format", async () => {
      const s = await compileField("val", "decimal");
      expect(s.type).toBe("string");
      expect(s.format).toBe("decimal");
    });

    it("maps decimal128 to string with decimal format", async () => {
      const s = await compileField("val", "decimal128");
      expect(s.type).toBe("string");
      expect(s.format).toBe("decimal");
    });
  });

  describe("date/time types", () => {
    it("maps utcDateTime to string with date-time format", async () => {
      const s = await compileField("val", "utcDateTime");
      expect(s.type).toBe("string");
      expect(s.format).toBe("date-time");
    });

    it("maps offsetDateTime to string with date-time format", async () => {
      const s = await compileField("val", "offsetDateTime");
      expect(s.type).toBe("string");
      expect(s.format).toBe("date-time");
    });

    it("maps unixTimestamp32 to integer with unix-timestamp format", async () => {
      const s = await compileField("val", "unixTimestamp32");
      expect(s.type).toBe("integer");
      expect(s.format).toBe("unix-timestamp");
    });

    it("maps plainDate to string with date format", async () => {
      const s = await compileField("val", "plainDate");
      expect(s.type).toBe("string");
      expect(s.format).toBe("date");
    });

    it("maps plainTime to string with time format", async () => {
      const s = await compileField("val", "plainTime");
      expect(s.type).toBe("string");
      expect(s.format).toBe("time");
    });

    it("maps duration to string with duration format", async () => {
      const s = await compileField("val", "duration");
      expect(s.type).toBe("string");
      expect(s.format).toBe("duration");
    });
  });

  describe("other scalar types", () => {
    it("maps string", async () => {
      const s = await compileField("val", "string");
      expect(s.type).toBe("string");
      expect(s.format).toBeUndefined();
    });

    it("maps boolean", async () => {
      const s = await compileField("val", "boolean");
      expect(s.type).toBe("boolean");
    });

    it("maps bytes to string with byte format", async () => {
      const s = await compileField("val", "bytes");
      expect(s.type).toBe("string");
      expect(s.format).toBe("byte");
    });

    it("maps url to string with uri format", async () => {
      const s = await compileField("val", "url");
      expect(s.type).toBe("string");
      expect(s.format).toBe("uri");
    });
  });

  describe("intrinsic types", () => {
    it("maps unknown to the unconstrained schema, not string", async () => {
      const s = await compileField("val", "unknown");
      expect(s).toStrictEqual({});
    });

    it("maps null to type null", async () => {
      const s = await compileField("val", "null");
      expect(s.type).toBe("null");
    });

    it("maps nullable unions to anyOf with a null variant", async () => {
      const s = await compileField("val", "string | null");
      const variants = s.anyOf as JsonSchema[];
      expect(variants).toHaveLength(2);
      expect(variants[0]?.type).toBe("string");
      expect(variants[1]?.type).toBe("null");
    });

    it("maps a nullable unknown to the unconstrained schema", async () => {
      const s = await compileField("val", "unknown | null");
      const validate = new Ajv({ strict: false }).compile(s);

      expect(s).toStrictEqual({});
      expect(validate(5)).toBe(true);
      expect(validate({})).toBe(true);
    });

    it("maps unknown beside a scalar to the unconstrained schema", async () => {
      await expect(
        compileField("val", "unknown | int32"),
      ).resolves.toStrictEqual({});
    });

    it("maps two unknowns to the unconstrained schema", async () => {
      await expect(
        compileField("val", "unknown | unknown"),
      ).resolves.toStrictEqual({});
    });

    it("maps an alias of a nullable unknown to the unconstrained schema", async () => {
      const doc = await compileAndValidateOrThrow(`
        namespace Test;
        alias Anything = unknown | null;
        model Event {
          val: Anything;
        }
        @channel("events")
        op publish(): Event;
      `);

      expect(getProp(doc, "Event", "val")).toStrictEqual({});
    });

    it("declares a named union with an unknown variant as the unconstrained schema", async () => {
      const doc = await compileAndValidateOrThrow(`
        namespace Test;
        union Maybe { nothing: null, anything: unknown }
        model Event {
          val: Maybe;
        }
        @channel("events")
        op publish(): Event;
      `);

      expect(getSchema(doc, "Maybe")).toStrictEqual({});
      expect(getProp(doc, "Event", "val")).toStrictEqual({});
    });

    it("writes two null variants once", async () => {
      await expect(compileField("val", "null | null")).resolves.toStrictEqual({
        type: "null",
      });
    });

    it("writes two equal string literals once", async () => {
      await expect(compileField("val", '"a" | "a"')).resolves.toStrictEqual({
        enum: ["a"],
        type: "string",
      });
    });

    it("writes two equal number literals once", async () => {
      await expect(compileField("val", "1 | 1")).resolves.toStrictEqual({
        const: 1,
      });
    });

    it("writes two equal model variants once", async () => {
      const doc = await compileAndValidateOrThrow(`
        namespace Test;
        model Item { id: string }
        model Event {
          val: Item | Item;
        }
        @channel("events")
        op publish(): Event;
      `);

      expect(getProp(doc, "Event", "val")).toStrictEqual({
        $ref: "#/components/schemas/Item",
      });
    });

    it("declares a named union of equal variants once", async () => {
      const doc = await compileAndValidateOrThrow(`
        namespace Test;
        union Twice { a: null, b: null }
        model Event {
          val: Twice;
        }
        @channel("events")
        op publish(): Event;
      `);

      expect(getSchema(doc, "Twice")).toStrictEqual({ type: "null" });
      expect(getProp(doc, "Event", "val")).toStrictEqual({ type: "null" });
    });

    it("maps Record<unknown> values to the unconstrained schema", async () => {
      const s = await compileField("val", "Record<unknown>");
      expect(s.type).toBe("object");
      expect(
        asJsonSchema(s.additionalProperties, "additionalProperties"),
      ).toStrictEqual({});
    });

    it("does not leak doc metadata across usages of unknown", async () => {
      // Regression: interned unknown schemas were shared by reference, leaking @doc across usages.
      const doc = await compileAndValidateOrThrow(`
        namespace Test;
        model Event {
          @doc("Documented value")
          documented: unknown;
          plain: unknown;
        }
        @channel("events")
        op publish(): Event;
      `);
      const props = getSchema(doc, "Event").properties!;
      expect(props.documented!.description).toBe("Documented value");
      expect(props.plain!.description).toBeUndefined();
    });

    it("keeps a property's constraint and doc to itself when the type is shared", async () => {
      // The framework interns the schema of one type once.
      // Two properties of that type must not see each other's decorators.
      const doc = await compileAndValidateOrThrow(`
        namespace Test;
        alias Literal = { a: string };
        model Event {
          @minItems(1)
          @doc("At least one tag")
          tags: string[];
          plain: string[];
          @doc("Documented literal")
          documented: Literal;
          plainLiteral: Literal;
        }
        @channel("events")
        op publish(): Event;
      `);
      const props = getSchema(doc, "Event").properties!;
      expect(props.tags!.minItems).toBe(1);
      expect(props.tags!.description).toBe("At least one tag");
      expect(props.plain!.minItems).toBeUndefined();
      expect(props.plain!.description).toBeUndefined();
      expect(props.documented!.description).toBe("Documented literal");
      expect(props.plainLiteral!.description).toBeUndefined();
      expect(asJsonSchema(props.plainLiteral, "plainLiteral")).toStrictEqual({
        type: "object",
        properties: { a: { type: "string" } },
        required: ["a"],
      });
    });
  });

  describe("tuple types", () => {
    it("maps a tuple of primitives to array with per-position items", async () => {
      const s = await compileField("pair", "[string, int32]");
      expect(s.type).toBe("array");
      expect(Array.isArray(s.items)).toBe(true);
      const items = s.items as unknown[];
      expect(items).toHaveLength(2);
    });

    it("produces valid output for tuple of named models", async () => {
      const doc = await compileAndValidateOrThrow(`
        namespace Test;
        model A { x: string; }
        model B { y: int32; }
        model Event {
          pair: [A, B];
        }
        @channel("events")
        op publish(): Event;
      `);
      const pair = doc?.components?.schemas?.Event?.properties?.pair as Record<
        string,
        unknown
      >;
      expect(pair?.type).toBe("array");
      const items = pair?.items as Record<string, unknown>[];
      expect(Array.isArray(items)).toBe(true);
      expect(items).toHaveLength(2);
      expect(items[0]).toStrictEqual({ $ref: "#/components/schemas/A" });
      expect(items[1]).toStrictEqual({ $ref: "#/components/schemas/B" });
    });

    it("produces valid output for tuple of mixed primitives and named models", async () => {
      const doc = await compileAndValidateOrThrow(`
        namespace Test;
        model Address { street: string; }
        model Event {
          triple: [string, int32, Address];
        }
        @channel("events")
        op publish(): Event;
      `);
      const triple = doc?.components?.schemas?.Event?.properties
        ?.triple as Record<string, unknown>;
      expect(triple?.type).toBe("array");
      const items = triple?.items as Record<string, unknown>[];
      expect(items).toHaveLength(3);
      expect(items[0]).toStrictEqual({ type: "string" });
      expect(items[1]).toStrictEqual({ format: "int32", type: "integer" });
      expect(items[2]).toStrictEqual({
        $ref: "#/components/schemas/Address",
      });
    });
  });

  describe("literal types", () => {
    it("maps string literal property to const", async () => {
      const doc = await compileAndValidateOrThrow(`
        namespace Test;
        scalar Status extends string;
        model Event {
          status: "active";
        }
        @channel("events")
        op publish(): Event;
      `);
      const s = getProp(doc, "Event", "status");
      expect(s.const).toBe("active");
    });

    it("maps numeric literal property to const", async () => {
      const doc = await compileAndValidateOrThrow(`
        namespace Test;
        model Event {
          count: 42;
        }
        @channel("events")
        op publish(): Event;
      `);
      const s = getProp(doc, "Event", "count");
      expect(s.const).toBe(42);
    });

    it("maps boolean literal property to const", async () => {
      const doc = await compileAndValidateOrThrow(`
        namespace Test;
        model Event {
          active: true;
        }
        @channel("events")
        op publish(): Event;
      `);
      const s = getProp(doc, "Event", "active");
      expect(s.const).toBe(true);
    });
  });

  describe("all-optional model has no required array", () => {
    it("omits required when all properties are optional", async () => {
      const doc = await compileAndValidateOrThrow(`
        namespace Test;
        model Event {
          name?: string;
          age?: int32;
        }
        @channel("events")
        op publish(): Event;
      `);
      const s = getSchema(doc, "Event");
      expect(s.required).toBeUndefined();
    });

    it("includes required when some properties are required", async () => {
      const doc = await compileAndValidateOrThrow(`
        namespace Test;
        model Event {
          id: string;
          name?: string;
        }
        @channel("events")
        op publish(): Event;
      `);
      const s = getSchema(doc, "Event");
      expect(s.required).toStrictEqual(["id"]);
    });
  });

  describe("array of primitive types", () => {
    it("maps string[] to array with string items", async () => {
      const s = await compileField("tags", "string[]");
      expect(s.type).toBe("array");
      expect(asJsonSchema(s.items, "items").type).toBe("string");
    });

    it("maps int32[] to array with integer items", async () => {
      const s = await compileField("nums", "int32[]");
      expect(s.type).toBe("array");
      expect(asJsonSchema(s.items, "items").type).toBe("integer");
    });

    it("maps boolean[] to array with boolean items", async () => {
      const s = await compileField("flags", "boolean[]");
      expect(s.type).toBe("array");
      expect(asJsonSchema(s.items, "items").type).toBe("boolean");
    });
  });

  describe("named model references", () => {
    it("maps nested model reference as $ref", async () => {
      const doc = await compileAndValidateOrThrow(`
        namespace Test;
        model Address { street: string; city: string; }
        model User {
          name: string;
          address: Address;
        }
        @channel("users")
        op publish(): User;
      `);
      const schema = getSchema(doc, "User");
      const props = schema.properties!;
      expect(props.address.$ref).toBe("#/components/schemas/Address");
      expect(getSchema(doc, "Address").type).toBe("object");
    });

    it("maps array of named models with $ref items", async () => {
      const doc = await compileAndValidateOrThrow(`
        namespace Test;
        model Item { sku: string; }
        model Order {
          items: Item[];
        }
        @channel("orders")
        op publish(): Order;
      `);
      const schema = getSchema(doc, "Order");
      const props = schema.properties!;
      expect(asJsonSchema(props.items, "items").type).toBe("array");
      expect(
        asJsonSchema(asJsonSchema(props.items, "items").items, "items.items")
          .$ref,
      ).toBe("#/components/schemas/Item");
    });
  });

  describe("string-literal union", () => {
    it("maps string literal union to enum", async () => {
      const doc = await compileAndValidateOrThrow(`
        namespace Test;
        model Event {
          status: "pending" | "active" | "closed";
        }
        @channel("events")
        op publish(): Event;
      `);
      const s = getProp(doc, "Event", "status");
      expect(s.enum).toStrictEqual(["pending", "active", "closed"]);
    });
  });

  describe("array of enum types", () => {
    it("maps Status[] to an array whose items $ref the enum schema", async () => {
      const doc = await compileAndValidateOrThrow(`
        namespace Test;
        enum Status { active, closed, pending }
        model Event {
          statuses: Status[];
        }
        @channel("events")
        op publish(): Event;
      `);
      expect(getProp(doc, "Event", "statuses")).toStrictEqual({
        type: "array",
        items: { $ref: "#/components/schemas/Status" },
      });
      expect(getSchema(doc, "Status")).toStrictEqual({
        type: "string",
        enum: ["active", "closed", "pending"],
      });
    });

    it("keeps explicit member values in the schema an enum array refers to", async () => {
      const doc = await compileAndValidateOrThrow(`
        namespace Test;
        enum Status {
          active: "is-active",
          closed: "is-closed",
        }
        model Event {
          statuses: Status[];
        }
        @channel("events")
        op publish(): Event;
      `);
      expect(getSchema(doc, "Status").enum).toStrictEqual([
        "is-active",
        "is-closed",
      ]);
    });

    it("lets a scalar and an array property share one enum schema", async () => {
      const doc = await compileAndValidateOrThrow(`
        namespace Test;
        enum Status { active, closed }
        model Event {
          current: Status;
          history: Status[];
        }
        @channel("events")
        op publish(): Event;
      `);
      expect(getProp(doc, "Event", "current")).toStrictEqual({
        $ref: "#/components/schemas/Status",
      });
      expect(
        asJsonSchema(getProp(doc, "Event", "history").items, "items"),
      ).toStrictEqual({ $ref: "#/components/schemas/Status" });
      expect(Object.keys(doc.components!.schemas!)).toStrictEqual([
        "Event",
        "Status",
      ]);
    });

    it("maps an enum array return type to an inline array payload", async () => {
      const doc = await compileAndValidateOrThrow(`
        namespace Test;
        enum Status { active, closed }
        @channel("events")
        op publish(): Status[];
      `);
      const message = inlineObject(
        doc.components?.messages?.publish,
        "message",
      );
      expect(inlineObject(message.payload, "payload")).toStrictEqual({
        type: "array",
        items: { $ref: "#/components/schemas/Status" },
      });
    });

    it("maps a nested enum array to an array of arrays", async () => {
      const doc = await compileAndValidateOrThrow(`
        namespace Test;
        enum Status { active, closed }
        model Event {
          batches: Status[][];
        }
        @channel("events")
        op publish(): Event;
      `);
      const outer = getProp(doc, "Event", "batches");
      expect(outer.type).toBe("array");
      const inner = asJsonSchema(outer.items, "items");
      expect(inner.type).toBe("array");
      expect(asJsonSchema(inner.items, "items.items")).toStrictEqual({
        $ref: "#/components/schemas/Status",
      });
    });

    it("keeps @doc and array constraints on the array, off the enum items", async () => {
      const doc = await compileAndValidateOrThrow(`
        namespace Test;
        enum Status { active, closed }
        model Event {
          @doc("Every status seen so far")
          @minItems(1)
          @maxItems(3)
          statuses: Status[];
        }
        @channel("events")
        op publish(): Event;
      `);
      expect(getProp(doc, "Event", "statuses")).toStrictEqual({
        type: "array",
        description: "Every status seen so far",
        minItems: 1,
        maxItems: 3,
        items: { $ref: "#/components/schemas/Status" },
      });
    });

    it("maps an array of string literals to an inline enum per item", async () => {
      const doc = await compileAndValidateOrThrow(`
        namespace Test;
        model Event {
          statuses: ("active" | "closed")[];
        }
        @channel("events")
        op publish(): Event;
      `);
      expect(getProp(doc, "Event", "statuses")).toStrictEqual({
        type: "array",
        items: { type: "string", enum: ["active", "closed"] },
      });
    });
  });

  describe("stdlib collection templates of an enum", () => {
    it("maps Array<Status> exactly like Status[]", async () => {
      const doc = await compileAndValidateOrThrow(`
        namespace Test;
        enum Status { active, closed }
        model Event {
          templated: Array<Status>;
          plain: Status[];
        }
        @channel("events")
        op publish(): Event;
      `);
      expect(getProp(doc, "Event", "templated")).toStrictEqual({
        type: "array",
        items: { $ref: "#/components/schemas/Status" },
      });
      expect(getProp(doc, "Event", "templated")).toStrictEqual(
        getProp(doc, "Event", "plain"),
      );
    });

    it("maps Record<Status> to an object whose values $ref the enum schema", async () => {
      const doc = await compileAndValidateOrThrow(`
        namespace Test;
        enum Status { active, closed }
        model Event {
          byName: Record<Status>;
        }
        @channel("events")
        op publish(): Event;
      `);
      expect(getProp(doc, "Event", "byName")).toStrictEqual({
        type: "object",
        additionalProperties: { $ref: "#/components/schemas/Status" },
      });
    });
  });

  describe("enum types by member value", () => {
    it("refers to an integer enum property through its declared schema", async () => {
      const doc = await compileAndValidateOrThrow(`
        namespace Test;
        enum Level { low: 1, high: 2 }
        model Event {
          level: Level;
        }
        @channel("events")
        op publish(): Event;
      `);
      expect(getProp(doc, "Event", "level")).toStrictEqual({
        $ref: "#/components/schemas/Level",
      });
      expect(getSchema(doc, "Level")).toStrictEqual({
        enum: [1, 2],
        type: "integer",
      });
    });

    it("keeps an enum of member names typed as string", async () => {
      const schema = await compileEnumSchema("enum Level { low, high }");
      expect(schema).toStrictEqual({
        enum: ["low", "high"],
        type: "string",
      });
    });

    it("keeps an enum of explicit strings typed as string", async () => {
      const schema = await compileEnumSchema(
        'enum Level { low: "lo", high: "hi" }',
      );
      expect(schema).toStrictEqual({
        enum: ["lo", "hi"],
        type: "string",
      });
    });

    it("types an enum of integers as integer", async () => {
      const schema = await compileEnumSchema("enum Level { low: 1, high: 2 }");
      expect(schema).toStrictEqual({
        enum: [1, 2],
        type: "integer",
      });
    });

    it("types an enum that mixes floats and integers as number", async () => {
      const schema = await compileEnumSchema(
        "enum Level { half: 0.5, whole: 1, neg: -2.25 }",
      );
      expect(schema).toStrictEqual({
        enum: [0.5, 1, -2.25],
        type: "number",
      });
    });

    it("leaves an enum that mixes numbers and strings without a type", async () => {
      const schema = await compileEnumSchema(
        'enum Level { one: 1, two: "two" }',
      );
      expect(schema).toStrictEqual({
        enum: [1, "two"],
      });
    });

    it("decides the type of a spread enum from its copied values", async () => {
      const schema = await compileEnumSchema(`
        enum Numbers { low: 1, high: 2 }
        enum Level { ...Numbers, extra: "x" }
      `);
      expect(schema).toStrictEqual({
        enum: [1, 2, "x"],
      });
    });
  });

  describe("enum member types", () => {
    it("maps a nullable enum member to its value beside null", async () => {
      const s = await compileStatusField("Status.active | null");
      const validate = new Ajv({ strict: false }).compile(s);

      expect(s).toStrictEqual({
        anyOf: [{ const: "active" }, { type: "null" }],
      });
      expect(validate("active")).toBe(true);
      expect(validate(null)).toBe(true);
      expect(validate("retired")).toBeFalsy();
    });

    it("maps a union of enum members to their values", async () => {
      await expect(
        compileStatusField("Status.active | Status.retired"),
      ).resolves.toStrictEqual({
        anyOf: [{ const: "active" }, { const: "retired" }],
      });
    });

    it("maps a numeric enum member to its number", async () => {
      await expect(
        compileStatusField("Status.code | null"),
      ).resolves.toStrictEqual({
        anyOf: [{ const: 7 }, { type: "null" }],
      });
    });

    it("maps a property typed as an enum member to its value", async () => {
      await expect(compileStatusField("Status.active")).resolves.toStrictEqual({
        const: "active",
      });
    });

    it("maps an array of enum members to items of that value", async () => {
      await expect(
        compileStatusField("Status.active[]"),
      ).resolves.toStrictEqual({
        items: { const: "active" },
        type: "array",
      });
    });

    it("declares a named union of enum members with their values", async () => {
      const doc = await compileAndValidateOrThrow(`
        namespace Test;
        enum Status { active, retired }
        union Statuses { a: Status.active, b: Status.retired }
        model Event {
          val: Statuses;
        }
        @channel("events")
        op publish(): Event;
      `);

      expect(getSchema(doc, "Statuses")).toStrictEqual({
        anyOf: [{ const: "active" }, { const: "retired" }],
      });
      expect(getProp(doc, "Event", "val")).toStrictEqual(
        getSchema(doc, "Statuses"),
      );
    });

    it("keeps a string template typed as string", async () => {
      await expect(
        compileField("val", `"id-\${string}"`),
      ).resolves.toStrictEqual({
        type: "string",
      });
      await expect(
        compileField("val", `"id-\${string}" | null`),
      ).resolves.toStrictEqual({
        anyOf: [{ type: "string" }, { type: "null" }],
      });
    });
  });
});
