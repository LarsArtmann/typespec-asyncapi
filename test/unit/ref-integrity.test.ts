/**
 * Locks the contract of the $ref integrity helpers in
 * test/utils/ref-integrity.ts: collectRefs gathers every string stored under
 * a `$ref` key, and danglingRefs reports the local `#...` pointers of a
 * document that resolve to nothing.
 */

import { collectRefs, danglingRefs } from "../utils/ref-integrity.js";

const doc = {
  a: { b: 1, "~": 2 },
  "a/b": { c: null },
  list: [{ d: 3 }],
  self: null,
};

const docWithRefs = (refs: string[]): Record<string, unknown> => ({
  refs: refs.map((ref) => ({ $ref: ref })),
});

describe("ref integrity helpers", () => {
  describe("collectRefs", () => {
    it("collects $ref strings depth-first in encounter order", () => {
      const value = {
        a: { $ref: "#/x" },
        b: [{ $ref: "#/y" }, { c: 1 }],
        d: null,
      };
      expect(collectRefs(value)).toEqual(["#/x", "#/y"]);
    });

    it("skips $ref values that are not strings", () => {
      const value = { $ref: 42, a: { $ref: null }, b: { $ref: "#/ok" } };
      expect(collectRefs(value)).toEqual(["#/ok"]);
    });

    it.each([
      ["null", null],
      ["string", "x"],
      ["number", 42],
      ["undefined", undefined],
      ["boolean", true],
    ])("returns nothing for non-container values (%s)", (_label, value) => {
      expect(collectRefs(value)).toEqual([]);
    });

    it("stops on cyclic objects", () => {
      const cycle: Record<string, unknown> = { $ref: "#/a" };
      cycle.self = cycle;
      expect(collectRefs(cycle)).toEqual(["#/a"]);
    });
  });

  describe("danglingRefs", () => {
    it.each([
      "#",
      "#/a/b",
      "#/a~0",
      "#/a~1b/c",
      "#/list/0/d",
      "#/self",
    ])("resolves every well-formed local pointer (%s)", (ref) => {
      expect(danglingRefs(docWithRefs([ref]))).toEqual([]);
    });

    it.each([
      "#/a/c",
      "#/a/b/extra",
      "#/list/5",
      "#/list/0/x",
      "#/toString",
      "#/constructor",
      "#/a%E0%A4%A",
    ])("reports pointers that resolve to nothing (%s)", (ref) => {
      expect(danglingRefs(docWithRefs([ref]))).toEqual([ref]);
    });

    it("decodes URI-encoded tokens", () => {
      const encoded = { "a b": { c: 1 }, "50%": { c: 2 } };
      expect(danglingRefs(docWithRefs(["#/a%20b/c"]))).toEqual([]);
      expect(danglingRefs(docWithRefs(["#/50%25/c"]))).toEqual([]);
    });

    it("ignores references outside the document", () => {
      const value = {
        r: { $ref: "https://example.com/x" },
        s: { $ref: "schemas/Item.yaml" },
        t: { $ref: "" },
      };
      expect(danglingRefs(value)).toEqual([]);
    });

    it("reports each dangling pointer once, in encounter order", () => {
      const value = {
        r: { $ref: "#/missing" },
        s: [{ $ref: "#/missing" }, { $ref: "#/also-missing" }],
      };
      expect(danglingRefs(value)).toEqual(["#/missing", "#/also-missing"]);
    });
  });
});
