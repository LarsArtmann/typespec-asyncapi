/**
 * Locks the contract of the $ref integrity helpers in
 * test/utils/ref-integrity.ts: collectRefs gathers every string stored under
 * a `$ref` key, and danglingRefs reports the local `#...` pointers of a
 * document that resolve to nothing.
 */

import { collectRefs, danglingRefs } from "../utils/ref-integrity.js";

const base: Record<string, unknown> = {
  a: { b: 1, "~": 2 },
  "a/b": { c: null },
  list: [{ d: 3 }],
  self: null,
};

function withRefs(
  data: Record<string, unknown>,
  refs: string[],
): Record<string, unknown> {
  return { ...data, refs: refs.map((ref) => ({ $ref: ref })) };
}

describe("ref integrity helpers", () => {
  describe("collectRefs", () => {
    it("collects $ref strings depth-first in encounter order", () => {
      const value = {
        a: { $ref: "#/x" },
        b: [{ $ref: "#/y" }, { c: 1 }],
        d: null,
      };
      expect(collectRefs(value)).toStrictEqual(["#/x", "#/y"]);
    });

    it("skips $ref values that are not strings", () => {
      const value = { $ref: 42, a: { $ref: null }, b: { $ref: "#/ok" } };
      expect(collectRefs(value)).toStrictEqual(["#/ok"]);
    });

    it("returns nothing for non-container values", () => {
      for (const value of [null, "x", 42, undefined, true]) {
        expect(collectRefs(value)).toStrictEqual([]);
      }
    });

    it("stops on cyclic objects", () => {
      const cycle: Record<string, unknown> = { $ref: "#/a" };
      cycle.self = cycle;
      expect(collectRefs(cycle)).toStrictEqual(["#/a"]);
    });
  });

  describe("danglingRefs", () => {
    it.each(["#", "#/a/b", "#/a/~0", "#/a~1b/c", "#/list/0/d", "#/self"])(
      "resolves every well-formed local pointer (%s)",
      (ref) => {
        expect(danglingRefs(withRefs(base, [ref]))).toStrictEqual([]);
      },
    );

    it.each([
      "#/a/c",
      "#/a/b/extra",
      "#/list/5",
      "#/list/0/x",
      "#/a~0",
      "#/toString",
      "#/constructor",
      "#/a%E0%A4%A",
    ])("reports pointers that resolve to nothing (%s)", (ref) => {
      expect(danglingRefs(withRefs(base, [ref]))).toStrictEqual([ref]);
    });

    it("decodes URI-encoded tokens", () => {
      const data = { "a b": { c: 1 }, "50%": { c: 2 } };
      const refs = ["#/a%20b/c", "#/50%25/c"];
      expect(danglingRefs(withRefs(data, refs))).toStrictEqual([]);
    });

    it("ignores references outside the document", () => {
      const value = {
        r: { $ref: "https://example.com/x" },
        s: { $ref: "schemas/Item.yaml" },
        t: { $ref: "" },
      };
      expect(danglingRefs(value)).toStrictEqual([]);
    });

    it("reports each dangling pointer once, in encounter order", () => {
      const value = {
        r: { $ref: "#/missing" },
        s: [{ $ref: "#/missing" }, { $ref: "#/also-missing" }],
      };
      expect(danglingRefs(value)).toStrictEqual([
        "#/missing",
        "#/also-missing",
      ]);
    });
  });
});
