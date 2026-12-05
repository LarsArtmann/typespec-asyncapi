## Symptom

`@visibility(Lifecycle.Delete)` and `@visibility(Lifecycle.Query)` on a property change nothing in the emitted schema and report nothing, while `Lifecycle.Read` becomes `readOnly`. On 1.4.0 (`aa5191c4`) a model with these three properties:

```typespec
model Event {
  @visibility(Lifecycle.Delete) doomed: string;
  @visibility(Lifecycle.Query) queried: string;
  @visibility(Lifecycle.Read) readable: string;
}
```

emits `doomed: { type: "string" }`, `queried: { type: "string" }` and `readable: { type: "string", readOnly: true }`, with no diagnostic.

## Root cause (source)

`src/constraint-mapper.ts:167` to `:172`: the mapping reads only `Read` and `Create`/`Update` for `readOnly` and `writeOnly`. `Delete` and `Query` have no JSON Schema equivalent and are dropped without a word.

## Fix

- [ ] Report a warning when a lifecycle value without a mapping is used on a property that is emitted.
- [ ] Document the mapping table in `website/src/content/docs/guides/schemas.md`.

## To verify

The program reports one warning per unmapped lifecycle value; the `Read`, `Create` and `Update` behaviour is unchanged.

---

💘 Generated with Crush
