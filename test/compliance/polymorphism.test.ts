/**
 * Polymorphism & Schema Composition Compliance
 *
 * Tests allOf for model inheritance, discriminator on models, anyOf for
 * unions of models (oneOf where the union is discriminated), and verification
 * that mixed-type unions and string-literal unions retain their existing
 * behavior.
 *
 * All output validated against the official AsyncAPI 3.1.0 JSON Schema.
 */

import {
  acceptsInstance,
  compileAndValidateOrThrow,
} from "../utils/schema-validator.js";
import type {
  ParsedAsyncAPIDocument,
  JsonSchema,
} from "../../src/domain/models/asyncapi-document.js";
import { asJsonSchema, inlineObject } from "../utils/type-guards.js";

function getSchema(doc: ParsedAsyncAPIDocument, name: string): JsonSchema {
  return doc.components!.schemas![name];
}

describe("allOf for model inheritance", () => {
  it("emits allOf for derived model with empty body", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Test;
      model Animal { name: string; }
      model Dog extends Animal {}
      @channel("events") op publish(): Dog;
    `);
    const dog = getSchema(doc, "Dog");
    expect(dog.allOf).toHaveLength(1);
    expect(dog.allOf![0].$ref).toBe("#/components/schemas/Animal");
    expect(dog.type).toBe("object");
  });

  it("property override: derived property narrows base type", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Test;
      model Base { kind: string; name: string; }
      model Derived extends Base { kind: "special"; extra: boolean; }
      @channel("events") op publish(): Derived;
    `);
    const derived = getSchema(doc, "Derived");
    expect(derived.allOf![0].$ref).toBe("#/components/schemas/Base");
    expect(derived.properties!.kind).toStrictEqual({ const: "special" });
    expect(derived.properties!.extra.type).toBe("boolean");
    const base = getSchema(doc, "Base");
    expect(base.properties!.kind.type).toBe("string");
  });

  it("allOf with deprecated and doc metadata on both models", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Test;
      @doc("Base model description")
      model Base { id: string; }
      #deprecated "Use NewDerived instead"
      model Derived extends Base { name: string; }
      @channel("events") op publish(): Derived;
    `);
    const derived = getSchema(doc, "Derived");
    expect(derived.allOf).toBeDefined();
    expect(derived.deprecated).toBe(true);
    expect(derived.properties!.name).toBeDefined();
    const base = getSchema(doc, "Base");
    expect(base.description).toBe("Base model description");
  });

  it("deeply nested inheritance: 4-level chain produces linked allOf", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Test;
      model A { a: string; }
      model B extends A { b: string; }
      model C extends B { c: string; }
      model D extends C { d: string; }
      @channel("events") op publish(): D;
    `);
    const d = getSchema(doc, "D");
    expect(d.allOf![0].$ref).toBe("#/components/schemas/C");
    expect(d.properties!.d).toBeDefined();
    expect(d.properties!.a).toBeUndefined();

    const c = getSchema(doc, "C");
    expect(c.allOf![0].$ref).toBe("#/components/schemas/B");

    const b = getSchema(doc, "B");
    expect(b.allOf![0].$ref).toBe("#/components/schemas/A");

    const a = getSchema(doc, "A");
    expect(a.allOf).toBeUndefined();
  });
});

describe("@discriminator on models", () => {
  it("emits discriminator keyword on model with @discriminator", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Test;
      @discriminator("kind")
      model Animal {
        kind: string;
        name: string;
      }
      @channel("events") op publish(): Animal;
    `);
    const animal = getSchema(doc, "Animal");
    expect(animal.discriminator).toBe("kind");
    expect(animal.properties!.kind).toBeDefined();
    expect(animal.properties!.name).toBeDefined();
  });

  it("full polymorphic pattern: discriminator parent + allOf child", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Test;
      @discriminator("kind")
      model Animal {
        kind: string;
        name: string;
      }
      model Dog extends Animal {
        kind: "dog";
        breed: string;
      }
      model Cat extends Animal {
        kind: "cat";
        whiskers: int32;
      }
      @channel("events") op publish(): Dog;
      @channel("events2") op publish2(): Cat;
    `);
    const animal = getSchema(doc, "Animal");
    expect(animal.discriminator).toBe("kind");

    const dog = getSchema(doc, "Dog");
    expect(dog.allOf![0].$ref).toBe("#/components/schemas/Animal");
    expect(dog.properties!.kind).toStrictEqual({ const: "dog" });
    expect(dog.properties!.breed).toBeDefined();

    const cat = getSchema(doc, "Cat");
    expect(cat.allOf![0].$ref).toBe("#/components/schemas/Animal");
    expect(cat.properties!.kind).toStrictEqual({ const: "cat" });
    expect(cat.properties!.whiskers).toBeDefined();
  });

  it("discriminator does not appear on models without @discriminator", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Test;
      model Plain { id: string; }
      @channel("events") op publish(): Plain;
    `);
    const plain = getSchema(doc, "Plain");
    expect(plain.discriminator).toBeUndefined();
  });

  it("auto-adds discriminator property to required array", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Test;
      @discriminator("kind")
      model Animal {
        kind: string;
        name: string;
      }
      @channel("events") op publish(): Animal;
    `);
    const animal = getSchema(doc, "Animal");
    expect(animal.discriminator).toBe("kind");
    expect(animal.required).toContain("kind");
  });

  it("adds discriminator to required even when property is optional", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Test;
      @discriminator("type")
      model Event {
        type?: string;
        data: string;
      }
      @channel("events") op publish(): Event;
    `);
    const schema = getSchema(doc, "Event");
    expect(schema.discriminator).toBe("type");
    expect(schema.required).toContain("type");
  });
});

describe("anyOf for model-variant unions", () => {
  it("inline union of models emits anyOf with $ref", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Test;
      model Dog { breed: string; }
      model Cat { whiskers: int32; }
      model Owner { pet: Dog | Cat; }
      @channel("events") op publish(): Owner;
    `);
    const { pet } = getSchema(doc, "Owner").properties!;
    expect(pet.anyOf).toHaveLength(2);
    expect(pet.anyOf![0].$ref).toBe("#/components/schemas/Dog");
    expect(pet.anyOf![1].$ref).toBe("#/components/schemas/Cat");
    expect(pet.oneOf).toBeUndefined();
  });

  it("named union as property type emits anyOf with $ref", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Test;
      model Dog { breed: string; }
      model Cat { whiskers: int32; }
      union Pet { dog: Dog; cat: Cat; }
      model Owner { pet: Pet; }
      @channel("events") op publish(): Owner;
    `);
    const { pet } = getSchema(doc, "Owner").properties!;
    expect(pet.anyOf).toHaveLength(2);
    expect(pet.anyOf![0].$ref).toBe("#/components/schemas/Dog");
    expect(pet.anyOf![1].$ref).toBe("#/components/schemas/Cat");
    expect(pet.oneOf).toBeUndefined();
  });

  it("mixed-type union (string | int32) stays anyOf", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Test;
      model Event { value: string | int32; }
      @channel("events") op publish(): Event;
    `);
    const { value } = getSchema(doc, "Event").properties!;
    expect(value.anyOf).toHaveLength(2);
    expect(value.oneOf).toBeUndefined();
  });

  it("string-literal union stays enum", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Test;
      model Event { status: "active" | "inactive" | "pending"; }
      @channel("events") op publish(): Event;
    `);
    const { status } = getSchema(doc, "Event").properties!;
    expect(status.enum).toStrictEqual(["active", "inactive", "pending"]);
    expect(status.type).toBe("string");
    expect(status.oneOf).toBeUndefined();
    expect(status.anyOf).toBeUndefined();
  });

  it("three-model union emits anyOf with three refs", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Test;
      model A { a: string; }
      model B { b: string; }
      model C { c: string; }
      model Container { item: A | B | C; }
      @channel("events") op publish(): Container;
    `);
    const { item } = getSchema(doc, "Container").properties!;
    expect(item.anyOf).toHaveLength(3);
    expect(item.oneOf).toBeUndefined();
  });

  it("accepts a value that matches two variants whose shapes overlap (#357)", async () => {
    // A TypeSpec union is inclusive. `{ a, b }` belongs to the second variant.
    // A `oneOf` would reject it for matching both variants.
    const doc = await compileAndValidateOrThrow(`
      namespace Test;
      model Narrow { a: string; }
      model Wide { a: string; b: string; }
      union Shape { Narrow, Wide }
      model Holder { shape: Narrow | Wide; }
      @channel("events")
      op send(): { a: string } | { a: string; b: string };
    `);
    const schemas = doc.components!.schemas!;
    const [message] = Object.values(doc.components!.messages!);
    const payload = inlineObject(
      inlineObject(message, "message").payload,
      "payload",
    );
    expect(payload.oneOf).toBeUndefined();
    expect(payload.anyOf).toHaveLength(2);
    expect(acceptsInstance(schemas, payload, { a: "x", b: "y" })).toBe(true);
    expect(acceptsInstance(schemas, payload, { a: 1 })).toBeFalsy();

    const property = asJsonSchema(
      getSchema(doc, "Holder").properties!.shape,
      "shape",
    );
    expect(property.anyOf).toHaveLength(2);
    expect(
      acceptsInstance(schemas, getSchema(doc, "Holder"), {
        shape: { a: "x", b: "y" },
      }),
    ).toBe(true);

    const named = getSchema(doc, "Shape");
    expect(named.anyOf).toHaveLength(2);
    expect(acceptsInstance(schemas, named, { a: "x", b: "y" })).toBe(true);
  });

  it("tagged union keeps oneOf, in a declaration and inline", async () => {
    // Every variant requires `status` with its own literal.
    // No value matches two variants, so `oneOf` accepts what `anyOf` accepts.
    const doc = await compileAndValidateOrThrow(`
      namespace Test;
      enum Kind { success: "success", failure: "failure" }
      model Success {
        status: Kind.success;
        data: string;
      }
      model Failure {
        @encodedName("application/json", "status")
        outcome: "failure" | "aborted";
        message: string;
      }
      union Outcome { Success, Failure }
      model Holder { outcome: Outcome; }
      @channel("events")
      op send(): { status: "success", data: string } | { status: "failure" };
    `);
    const schemas = doc.components!.schemas!;
    for (const name of ["Outcome"]) {
      const union = getSchema(doc, name);
      expect(union.oneOf).toHaveLength(2);
      expect(union.anyOf).toBeUndefined();
      expect(
        acceptsInstance(schemas, union, { status: "success", data: "x" }),
      ).toBe(true);
      expect(
        acceptsInstance(schemas, union, { status: "aborted", message: "x" }),
      ).toBe(true);
      expect(acceptsInstance(schemas, union, { data: "x" })).toBeFalsy();
      expect(
        acceptsInstance(schemas, union, { status: "pending" }),
      ).toBeFalsy();
    }
    const property = asJsonSchema(
      getSchema(doc, "Holder").properties!.outcome,
      "outcome",
    );
    expect(property.oneOf).toHaveLength(2);

    const [message] = Object.values(doc.components!.messages!);
    const payload = inlineObject(
      inlineObject(message, "message").payload,
      "payload",
    );
    expect(payload.oneOf).toHaveLength(2);
    expect(payload.anyOf).toBeUndefined();
    expect(acceptsInstance(schemas, payload, { status: "failure" })).toBe(true);
    expect(
      acceptsInstance(schemas, payload, { status: "pending" }),
    ).toBeFalsy();
  });

  it("a tag that two variants share keeps anyOf", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Test;
      model First { kind: "a" | "both"; first: string; }
      model Second { kind: "both" | "b"; second: string; }
      union Shared { First, Second }
      @channel("events") op publish(): Shared;
    `);
    const shared = getSchema(doc, "Shared");
    expect(shared.anyOf).toHaveLength(2);
    expect(shared.oneOf).toBeUndefined();
    expect(
      acceptsInstance(doc.components!.schemas!, shared, {
        kind: "both",
        first: "x",
        second: "y",
      }),
    ).toBe(true);
  });

  it("a default and an extension keep an anyOf that is data", async () => {
    // The value below looks like a tagged union, but it is data.
    const shapesValue = `#{
        anyOf: #[
          #{
            type: "object",
            properties: #{ kind: #{ \`const\`: "a" } },
            required: #["kind"],
          },
          #{
            type: "object",
            properties: #{ kind: #{ \`const\`: "b" } },
            required: #["kind"],
          },
        ],
      }`;
    const doc = await compileAndValidateOrThrow(`
      namespace Test;
      model TagSchema {
        type?: string;
        properties?: Record<{ \`const\`?: string }>;
        required?: string[];
      }
      @jsonSchemaExtension("x-shapes", ${shapesValue})
      model Tagged {
        kind: "x";
        value: { anyOf?: TagSchema[] } = ${shapesValue};
      }
      @channel("events") op publish(): Tagged;
    `);
    const shapes = {
      anyOf: ["a", "b"].map((kind) => ({
        type: "object",
        properties: { kind: { const: kind } },
        required: ["kind"],
      })),
    };
    const tagged = getSchema(doc, "Tagged");
    expect(tagged["x-shapes"]).toStrictEqual(shapes);
    expect(tagged.properties!.value.default).toStrictEqual(shapes);
  });
});

describe("named union metadata propagation", () => {
  it("named union with @doc emits description alongside anyOf", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Test;
      model Dog { breed: string; }
      model Cat { whiskers: int32; }
      @doc("Any pet variant")
      union Pet { dog: Dog; cat: Cat; }
      model Owner { pet: Pet; }
      @channel("events") op publish(): Owner;
    `);
    const pet = getSchema(doc, "Pet");
    expect(pet.description).toBe("Any pet variant");
    expect(pet.anyOf).toHaveLength(2);
    expect(pet.anyOf![0].$ref).toBe("#/components/schemas/Dog");
  });

  it("named union with @summary emits title", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Test;
      model Dog { breed: string; }
      model Cat { whiskers: int32; }
      @summary("Pet variants")
      union Pet { dog: Dog; cat: Cat; }
      model Owner { pet: Pet; }
      @channel("events") op publish(): Owner;
    `);
    const pet = getSchema(doc, "Pet");
    expect(pet.title).toBe("Pet variants");
    expect(pet.anyOf).toHaveLength(2);
  });
});

describe("not keyword type availability", () => {
  it("jsonSchema type accepts not field", () => {
    const schema: JsonSchema = { not: { type: "null" } };
    expect(schema.not).toBeDefined();
    expect(schema.not!.type).toBe("null");
  });
});
