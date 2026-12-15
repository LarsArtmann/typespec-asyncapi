## Symptom

On master `2ab5e823`, with no diagnostic:

```typespec
model Item { id: string }
model Lookup<T> { name: string; ...Record<T> }
model Sub extends Lookup<{ a: string }> {}
model B<T> { own: T; base: string }
model A<T> extends B<T> { extra: boolean }
model Holder {
  sub: Sub;
  unspeakable: A<{ x: string }>;
  speakable: A<Item>;
}
```

The emitted schemas:

```yaml
Sub:
  {
    type: object,
    properties: {},
    allOf:
      [
        {
          type: object,
          properties: { name: { type: string } },
          required: [name],
        },
      ],
  }
unspeakable:
  { type: object, properties: { extra: { type: boolean } }, required: [extra] }
speakable: { $ref: "#/components/schemas/AItem" } # AItem has allOf: [{ $ref: "#/components/schemas/BItem" }]
```

`Sub` loses the record of its base: `Lookup<{ a: string }>` has `additionalProperties` when it is used directly, and the `allOf` entry of `Sub` has none, so an object with extra keys fails validation against `Sub`. The unspeakable `A<{ x: string }>` loses the base altogether: `own` and `base` are gone, while the speakable `A<Item>` is right.

## Root cause (source), verified by reading

In `src/schema-emitter.ts`:

- `baseSchemaOf` falls back to `collectPropertiesSchema(base, true)` for a template instance, which collects properties and never applies `withIndexer`.
- `modelInstantiation` returns `withIndexer(model, this.collectPropertiesSchema(model, false))` for a nameless instantiation and never looks at `model.baseModel`.

## Fix

- [ ] A base that is a template instance carries its indexer into the `allOf` entry of the derived model.
- [ ] A nameless instantiation with a base carries the base: inline, when the base has no `$ref`.
- [ ] Tests for both, and an instance check with AJV (`{ name: "n", extra: "x" }` passes `Sub`).

## To verify

`components.schemas.Sub.allOf[0]` has `additionalProperties`.

---

💘 Generated with Crush
