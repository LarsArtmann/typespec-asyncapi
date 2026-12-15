## Symptom

On master `8019ffcb`, with no diagnostic:

```typespec
@channel("events")
op send(): { a: string } | { a: string; b: string };
```

```yaml
payload:
  oneOf:
    - { type: object, properties: { a: { type: string } }, required: [a] }
    - {
        type: object,
        properties: { a: { type: string }, b: { type: string } },
        required: [a, b],
      }
```

AJV rejects `{ a: "x", b: "y" }` (`must match exactly one schema in oneOf`), although it is a valid value of the second variant in TypeSpec. `{ a: "x", b: 1 }` passes, because only the first variant matches it.

The same happens for named models whose shapes overlap, as a property type (`p: Narrow | Wide` with `model Narrow { a: string }` and `model Wide { a: string; b: string }` emits `oneOf` of two references) and as a named union (`union Shape { Narrow, Wide }` is declared as that `oneOf`). A union whose variants do not overlap is not affected: a discriminated one, or derived models that each narrow a property to a literal.

## Root cause (source), verified by reading

`composeUnionVariants` in `src/schema-fragments.ts` writes `oneOf` whenever every variant is a model, and `anyOf` otherwise. A TypeSpec union is inclusive: a value belongs to it when it matches at least one variant. `oneOf` requires exactly one, so every value that matches two variants is rejected.

## Fix

- [ ] Write `anyOf` for a union of models unless it is discriminated. Keep `oneOf` with the `discriminator` keyword where the union or its base carries `@discriminator`.
- [ ] Tests with instance checks: `{ a: "x", b: "y" }` passes the payload above; a discriminated union keeps `oneOf` and rejects a value without its discriminator property.
- [ ] Regenerate the golden files that lock a named union, and state the change in the changelog and the schema guide.

## To verify

The payload of `send()` is `anyOf` and `{ a: "x", b: "y" }` validates.

---

💘 Generated with Crush
