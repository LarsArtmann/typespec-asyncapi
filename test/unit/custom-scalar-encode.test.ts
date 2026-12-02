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
      }

      @channel("items")
      @publish
      op send(): Item;
    `);
    const schemas = doc.asyncApiDoc.components?.schemas;
    expect(schemas?.TextId).toStrictEqual({ type: "string" });
    expect(schemas?.Count).toStrictEqual({ type: "integer", format: "int32" });
    expect(schemas?.Blob).toStrictEqual({ type: "string" });
  });
});
