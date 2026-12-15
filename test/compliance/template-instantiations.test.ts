/**
 * AsyncAPI 3.1.0 Spec Compliance: Template Instantiations
 *
 * Template instantiations (`Page<User>`) must be declared under stable
 * argument-derived names (`PageUser`) — never as dangling `$ref`s to the
 * generic base name. Unspeakable instantiations inline instead.
 *
 * Naming rule (mirrors the asset-emitter's declarationName): base name
 * plus each argument's name with its first letter capitalized.
 */

import { compileAndValidateOrThrow } from "../utils/schema-validator.js";
import {
  compileAsyncAPISpecWithoutErrors,
  compileAsyncAPIWithoutErrors,
} from "../utils/test-helpers.js";
import { inlineObject } from "../utils/type-guards.js";

describe("spec Compliance: Template Instantiations", () => {
  it("declares Page<User> as PageUser with items $ref to User", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Test;
      model Page<T> { items: T[]; }
      model User { id: string; }
      model UserList { page: Page<User>; }
      op read(): UserList;
    `);

    const schemas = doc.components!.schemas!;
    expect(schemas.PageUser).toBeDefined();
    expect(schemas.UserList.properties.page).toStrictEqual({
      $ref: "#/components/schemas/PageUser",
    });
    expect(schemas.PageUser.properties.items.items).toStrictEqual({
      $ref: "#/components/schemas/User",
    });
    expect(schemas.Page).toBeUndefined();
  });

  it("declares Page<string> as PageString with string items", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Test;
      model Page<T> { items: T[]; }
      model OrderList { page: Page<string>; }
      op read(): OrderList;
    `);

    const schemas = doc.components!.schemas!;
    expect(schemas.PageString).toBeDefined();
    expect(schemas.PageString.properties.items.items).toStrictEqual({
      type: "string",
    });
  });

  it("capitalizes scalar argument names (int32 -> Int32)", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Test;
      model Box<T> { value: T; }
      model Counters { box: Box<int32>; }
      op read(): Counters;
    `);

    const schemas = doc.components!.schemas!;
    expect(schemas.BoxInt32).toBeDefined();
    expect(schemas.Counters.properties.box).toStrictEqual({
      $ref: "#/components/schemas/BoxInt32",
    });
  });

  it("resolves nested instantiations recursively (Page<Page<User>>)", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Test;
      model Page<T> { items: T[]; }
      model User { id: string; }
      model Nested { page: Page<Page<User>>; }
      op read(): Nested;
    `);

    const schemas = doc.components!.schemas!;
    expect(schemas.PagePageUser).toBeDefined();
    expect(schemas.PagePageUser.properties.items.items).toStrictEqual({
      $ref: "#/components/schemas/PageUser",
    });
    expect(schemas.PageUser).toBeDefined();
  });

  it("declares enum arguments with their name (Box<Status> -> BoxStatus)", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Test;
      model Box<T> { value: T; }
      enum Status { active, paused }
      model Holder { box: Box<Status>; }
      op read(): Holder;
    `);

    const schemas = doc.components!.schemas!;
    expect(schemas.BoxStatus).toBeDefined();
    expect(schemas.Status).toBeDefined();
    expect(schemas.BoxStatus.properties.value).toStrictEqual({
      $ref: "#/components/schemas/Status",
    });
  });

  it("declares direct op-return instantiations", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Test;
      model Page<T> { items: T[]; }
      model User { id: string; }
      op readUsers(): Page<User>;
    `);

    const schemas = doc.components!.schemas!;
    expect(schemas.PageUser).toBeDefined();
    const { payload } = doc.components!.messages!.PageUser as {
      payload?: unknown;
    };
    expect(payload).toStrictEqual({ $ref: "#/components/schemas/PageUser" });
  });

  it("inlines unspeakable instantiations instead of dangling refs", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Test;
      model Box<T> { value: T; }
      model Holder { box: Box<{ x: string; y: int32; }>; }
      op read(): Holder;
    `);

    const schemas = doc.components!.schemas!;
    expect(Object.keys(schemas)).toStrictEqual(["Holder"]);
    const inline = schemas.Holder.properties.box as Record<string, unknown>;
    expect(inline.$ref).toBeUndefined();
    expect(inline.type).toBe("object");
    const boxProps = inline.properties as Record<string, unknown>;
    const inlineValue = boxProps.value as Record<string, unknown>;
    expect(inlineValue.properties).toHaveProperty("x");
  });

  it("warns on schema-name collisions between models and instantiations", async () => {
    const result = await compileAsyncAPISpecWithoutErrors(`
      namespace Test;
      model Page<T> { items: T[]; }
      model User { id: string; }
      model PageUser { note: string; }
      model Holder { page: Page<User>; }
      op read(): Holder;
    `);
    const collisions = result.diagnostics.filter(
      (d) => d.code === "@lars-artmann/typespec-asyncapi/duplicate-schema-name",
    );
    expect(collisions.length).toBeGreaterThan(0);
  });

  it("inlines nested standard-library templates without duplicate declarations", async () => {
    const result = await compileAsyncAPIWithoutErrors(`
      import "@lars-artmann/typespec-asyncapi";
      import "@typespec/http";
      using TypeSpec.AsyncAPI;
      namespace Demo;
      model Envelope<T> { value: T; }
      model Event {
        first: TypeSpec.Http.HttpPart<string, #{ name: "first" }>;
        second: TypeSpec.Http.HttpPart<string, #{ name: "second" }>;
        owned: Envelope<string>;
      }
      @channel("events") @publish op send(): Event;
    `);
    expect(
      result.diagnostics
        .filter((d) => d.code.endsWith("duplicate-schema-name"))
        .map((d) => d.code),
    ).toStrictEqual([]);
    const { schemas } = result.asyncApiDoc.components;
    expect(schemas.HttpPartString).toBeUndefined();
    expect(schemas.Event.properties.first).toStrictEqual({
      properties: {},
      type: "object",
    });
    expect(schemas.Event.properties.second).toStrictEqual(
      schemas.Event.properties.first,
    );
    expect(schemas.Event.properties.owned).toStrictEqual({
      $ref: "#/components/schemas/EnvelopeString",
    });
    expect(schemas.EnvelopeString.properties.value).toStrictEqual({
      type: "string",
    });
  });

  it("keeps the base of an unspeakable instantiation", async () => {
    const doc = await compileAndValidateOrThrow(`
      model Base<T> { own: T; name: string }
      model Derived<T> extends Base<T> { extra: boolean }
      model Holder { value: Derived<{ x: string }> };
      op read(): Derived<{ x: string }>;
    `);

    const expected = {
      type: "object",
      properties: { extra: { type: "boolean" } },
      required: ["extra"],
      allOf: [
        {
          type: "object",
          properties: {
            own: {
              type: "object",
              properties: { x: { type: "string" } },
              required: ["x"],
            },
            name: { type: "string" },
          },
          required: ["own", "name"],
        },
      ],
    };
    expect(doc.components!.schemas!.Holder.properties.value).toStrictEqual(
      expected,
    );
    const message = inlineObject(doc.components!.messages!.read, "read");
    expect(message.payload).toStrictEqual(expected);
    expect(Object.keys(doc.components!.schemas!)).toStrictEqual(["Holder"]);
  });

  it("carries the whole base chain of an unspeakable instantiation", async () => {
    const doc = await compileAndValidateOrThrow(`
      model Zero<T> { zero: T }
      model One<T> extends Zero<T> { one: T }
      model Two<T> extends One<T> { two: T[] }
      model Holder { value: Two<{ x: string }> };
    `);

    const item = {
      type: "object",
      properties: { x: { type: "string" } },
      required: ["x"],
    };
    expect(doc.components!.schemas!.Holder.properties.value).toStrictEqual({
      type: "object",
      properties: { two: { type: "array", items: item } },
      required: ["two"],
      allOf: [
        {
          type: "object",
          properties: { one: item },
          required: ["one"],
          allOf: [
            { type: "object", properties: { zero: item }, required: ["zero"] },
          ],
        },
      ],
    });
  });
});
