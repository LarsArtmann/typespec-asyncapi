## Symptom

On master `3ee4c987`, with no diagnostic:

```typespec
model Holder { tags: string[] | null; }
```

```json
"tags": {
  "anyOf": [
    { "type": "object", "additionalProperties": { "type": "string" } },
    { "type": "null" }
  ]
}
```

The array became a map. The same happens for `Item[] | null`, `int32[] | null`, `Status[] | null` and `("a" | "b")[] | null`. `Record<string> | null` and a nullable tuple are emitted correctly. A nullable array as the return type of an operation is correct too, because it becomes one message per variant.

## Root cause (source)

`indexedModelSchema` in `src/schema-emitter.ts:182` maps every model with an indexer to `{ type: "object", additionalProperties }`. The union branch calls it at `src/schema-emitter.ts:343` for an array type, whose indexer is numeric.

## Fix

- [ ] An integer indexer emits `{ type: "array", items }`, a string indexer keeps `{ type: "object", additionalProperties }`.
- [ ] A property test that `T[] | null` emits what `T[]` emits with `{ type: "null" }` added, next to P9 in `test/property/payload-shapes.test.ts`.

## To verify

`tags: string[] | null` emits `anyOf: [{ type: "array", items: { type: "string" } }, { type: "null" }]`, and `Record<string> | null` is unchanged.

---

💘 Generated with Crush
