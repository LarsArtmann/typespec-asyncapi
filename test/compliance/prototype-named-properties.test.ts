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

  it("keeps a wire name of __proto__ as an own property", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Test;
      model Event {
        @encodedName("application/json", "__proto__")
        value: string;
      }
      op send(): Event;
    `);

    const properties = doc.components!.schemas!.Event.properties ?? {};
    expect(Object.keys(properties)).toStrictEqual(["__proto__"]);
    expect(Object.hasOwn(properties, "__proto__")).toBe(true);
    expect(doc.components!.schemas!.Event.required).toStrictEqual([
      "__proto__",
    ]);
  });
});
