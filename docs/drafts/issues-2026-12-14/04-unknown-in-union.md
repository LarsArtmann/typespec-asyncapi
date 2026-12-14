## Symptom

On master `9384487c`, with no diagnostic:

```typespec
model M {
  un: unknown | null;
  ui: unknown | int32;
  uu: unknown | unknown;
  u: unknown;
}
```

The emitted schemas:

```yaml
u: {}
un: { anyOf: [{ type: string }, { type: null }] }
ui: { anyOf: [{ type: string }, { type: integer, format: int32 }] }
uu: { anyOf: [{ type: string }, { type: string }] }
```

`unknown | null` accepts only strings and `null`, so a number or an object fails validation, although `unknown` accepts every value. The same union written through an alias (`alias A = unknown | null`) gives the same schema.

## Root cause (source)

In the union branch of `typeToSchema` in `src/schema-emitter.ts`, a variant schema without keys is replaced by `{ type: "string" }` (`Object.keys(s).length > 0 ? s : { type: "string" }`). `unknown` maps to `{}`, so it becomes a string.

## Fix

- [ ] A union with an `unknown` variant accepts every value: it emits `{}`, or an `anyOf` that contains `{}`.
- [ ] Two equal variants are written once (`null | null`).
- [ ] Tests: the four properties above, an alias, and an instance check with AJV (a number and an object validate).

## To verify

`M.properties.un` validates `5` and `{}`.

---

💘 Generated with Crush
