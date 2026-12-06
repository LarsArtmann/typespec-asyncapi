/**
 * Non-object operation return types must not leave dangling payload references
 * (issue #311).
 */

import { danglingRefs } from "../utils/ref-integrity.js";
import { compileAsyncAPI } from "../utils/test-helpers.js";

const returnShapes = [
  ["an array of a model", "Item[]"],
  ["a scalar", "string"],
  ["an array of scalars", "string[]"],
  ["a record", "Record<string>"],
  ["a tuple", "[string, int32]"],
  ["bytes", "bytes"],
  ["void", "void"],
] as const;

describe.each(returnShapes)("operation returning %s", (_label, returnType) => {
  it("emits no dangling reference and no error", async () => {
    const { asyncApiDoc, diagnostics } = await compileAsyncAPI(`
      namespace Demo;

      model Item {
        id: string;
      }

      @channel("c")
      @publish
      op send(): ${returnType};
    `);

    const errors = diagnostics.filter((d) => String(d.severity) === "error");
    expect(errors.map((d) => d.message)).toStrictEqual([]);
    expect(danglingRefs(asyncApiDoc)).toStrictEqual([]);
  });
});
