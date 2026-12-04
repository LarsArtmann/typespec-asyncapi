import { compileAndValidateOrThrow } from "../utils/schema-validator.js";

describe("spec compliance: properties named like Object.prototype members", () => {
  it("emits every property and its required entry", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Test;
      model Event {
        constructor: string;
        toString: string;
        hasOwnProperty: string;
        plain: string;
      }
      op send(): Event;
    `);

    const event = doc.components!.schemas!.Event;
    expect(Object.keys(event.properties ?? {}).toSorted()).toStrictEqual([
      "constructor",
      "hasOwnProperty",
      "plain",
      "toString",
    ]);
    expect(event.required?.toSorted()).toStrictEqual([
      "constructor",
      "hasOwnProperty",
      "plain",
      "toString",
    ]);
  });
});
