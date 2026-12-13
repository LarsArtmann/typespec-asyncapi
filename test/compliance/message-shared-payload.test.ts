import { compileAndValidateOrThrow } from "../utils/schema-validator.js";
import { inlineObject } from "../utils/type-guards.js";

describe("messages that share a payload model", () => {
  it("emits one message and one schema per model that extends the payload", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Demo;

      model User { id: string; name: string; }

      @message(#{ contentType: "application/json" })
      model UserCreated extends User {}

      @message(#{ contentType: "application/avro" })
      model UserDeleted extends User {}

      @channel("users")
      @publish
      op created(): UserCreated;

      @channel("users")
      @publish
      op deleted(): UserDeleted;
    `);

    const messages = doc.components?.messages ?? {};
    expect(Object.keys(messages).toSorted()).toStrictEqual([
      "UserCreated",
      "UserDeleted",
    ]);
    expect(inlineObject(messages.UserCreated, "UserCreated")).toMatchObject({
      name: "UserCreated",
      contentType: "application/json",
      payload: { $ref: "#/components/schemas/UserCreated" },
    });
    expect(inlineObject(messages.UserDeleted, "UserDeleted")).toMatchObject({
      name: "UserDeleted",
      contentType: "application/avro",
      payload: { $ref: "#/components/schemas/UserDeleted" },
    });

    const schemas = doc.components?.schemas ?? {};
    expect(Object.keys(schemas).toSorted()).toStrictEqual([
      "User",
      "UserCreated",
      "UserDeleted",
    ]);
    const composition = {
      type: "object",
      properties: {},
      allOf: [{ $ref: "#/components/schemas/User" }],
    };
    expect(
      inlineObject(schemas.UserCreated, "UserCreated schema"),
    ).toStrictEqual(composition);
    expect(
      inlineObject(schemas.UserDeleted, "UserDeleted schema"),
    ).toStrictEqual(composition);
  });
});
