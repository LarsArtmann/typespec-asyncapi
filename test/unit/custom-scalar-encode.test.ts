import { compileAsyncAPIWithoutErrors } from "../utils/test-helpers.js";

describe("custom scalar encoding", () => {
  it("uses the declared encoding for the JSON type of a derived scalar", async () => {
    const doc = await compileAsyncAPIWithoutErrors(`
      @service(#{ title: "Scalars" })
      namespace Scalars;

      @encode(string)
      scalar TextId extends int64;

      scalar Count extends int32;

      @encode("base64")
      scalar Blob extends bytes;

      model Item {
        id: TextId;
        count: Count;
        blob: Blob;
        @encode(string) plain: int32;
        @encode(string) text: Count;
        untouched: TextId;
      }

      @channel("items")
      @publish
      op send(): Item;
    `);
    const schemas = doc.asyncApiDoc.components?.schemas;
    expect(schemas?.TextId).toStrictEqual({ type: "string" });
    expect(schemas?.Count).toStrictEqual({ type: "integer", format: "int32" });
    expect(schemas?.Blob).toStrictEqual({ type: "string" });
    expect(schemas?.Item).toMatchObject({
      properties: {
        blob: { $ref: "#/components/schemas/Blob" },
        count: { $ref: "#/components/schemas/Count" },
        id: { $ref: "#/components/schemas/TextId" },
        plain: { type: "string" },
        text: { type: "string" },
        untouched: { $ref: "#/components/schemas/TextId" },
      },
    });
  });

  it("keeps null and applies the encoding to a nullable scalar property", async () => {
    const doc = await compileAsyncAPIWithoutErrors(`
      @service(#{ title: "Nullable" })
      namespace Nullable;

      scalar Count extends int32;

      model Holder {
        @encode(string) count: Count | null;
        @encode(string) plain: int32 | null;
        untouched: Count | null;
        both: int32 | string;
      }

      @channel("holder")
      @publish
      op send(): Holder;
    `);
    const properties = doc.asyncApiDoc.components?.schemas?.Holder.properties;
    expect(properties?.count).toStrictEqual({
      anyOf: [{ type: "string" }, { type: "null" }],
    });
    expect(properties?.plain).toStrictEqual({
      anyOf: [{ type: "string" }, { type: "null" }],
    });
    expect(properties?.untouched).toStrictEqual({
      anyOf: [{ $ref: "#/components/schemas/Count" }, { type: "null" }],
    });
  });

  it("does not add null for a union of one scalar", async () => {
    const doc = await compileAsyncAPIWithoutErrors(`
      @service(#{ title: "Quantities" })
      namespace Quantities;

      union Quantity {
        int32;
      }

      model Holder {
        @encode(string) count: Quantity;
      }

      @channel("holder")
      @publish
      op send(): Holder;
    `);
    const properties = doc.asyncApiDoc.components?.schemas?.Holder.properties;
    expect(properties?.count).toStrictEqual({ type: "string" });
  });
});
