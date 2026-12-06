/**
 * Characterization test: `@encode` on a union of two scalars leaves the
 * property schema unchanged, while a single scalar plus null still gets
 * the encoded inline schema.
 */
import { compileAsyncAPIWithoutErrors } from "../utils/test-helpers.js";
import { asJsonSchema, inlineObject } from "../utils/type-guards.js";

describe("@encode on union properties", () => {
  it("leaves a union of two scalars unchanged", async () => {
    const doc = await compileAsyncAPIWithoutErrors(`
      @service(#{ title: "Unions" })
      namespace Demo;

      model Item {
        @encode(string) encoded: int32 | int64;
        plain: int32 | int64;
        @encode(string) count: int32 | null;
        counts: int32 | null;
      }

      @channel("items")
      @publish
      op send(): Item;
    `);
    const properties = inlineObject(
      asJsonSchema(doc.asyncApiDoc.components?.schemas?.Item, "Item"),
      "Item schema",
    ).properties;
    const encoded = asJsonSchema(properties?.encoded, "encoded");
    const plain = asJsonSchema(properties?.plain, "plain");
    expect(encoded).toStrictEqual(plain);
    expect(JSON.stringify(encoded)).not.toBe(
      JSON.stringify({ type: "string" }),
    );
    expect(JSON.stringify(plain)).not.toBe(
      JSON.stringify({ type: "string" }),
    );
  });

  it("still inlines the encoding for one scalar plus null", async () => {
    const doc = await compileAsyncAPIWithoutErrors(`
      @service(#{ title: "Unions" })
      namespace Demo;

      model Item {
        @encode(string) encoded: int32 | int64;
        plain: int32 | int64;
        @encode(string) count: int32 | null;
        counts: int32 | null;
      }

      @channel("items")
      @publish
      op send(): Item;
    `);
    const properties = inlineObject(
      asJsonSchema(doc.asyncApiDoc.components?.schemas?.Item, "Item"),
      "Item schema",
    ).properties;
    const count = asJsonSchema(properties?.count, "count");
    const counts = asJsonSchema(properties?.counts, "counts");
    expect(count).toStrictEqual({
      anyOf: [{ type: "string" }, { type: "null" }],
    });
    expect(counts).not.toStrictEqual({
      anyOf: [{ type: "string" }, { type: "null" }],
    });
  });
});
