## Why

Three dangling-reference bugs reached master although the property suite has a `$ref` integrity invariant: non-object operation return types (#311), the `Page<Node>` recursion (fixed in #295) and keys named like `Object.prototype` members (fixed in `1c48a92e`). Each was found by a hand probe, not by the suite. The generators never produce those shapes.

## Proposal

- [ ] Add to the fast-check generators: non-object return types (`T[]`, scalars, `Record<string>`), keys named like `Object.prototype` members, indexed generics (`...Record<T>`).
- [ ] Assert in the suite that every `$ref` in an emitted document resolves, independent of AJV.
- [ ] Extend `test/importer/cli-reference.test.ts` to the "What is imported" table: each field name must appear in a `doc.fields(...)` supported list in `src/importer`.
- [ ] Unit test for `encodedPropertySchema`: `@encode` on a union of two scalars leaves the schema unchanged.

## To verify

Reverting `1c48a92e`, or reintroducing `op send(): Item[]`, makes the property suite fail.

---

💘 Generated with Crush
