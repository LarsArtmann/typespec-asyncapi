## Symptom

On master `0cd03442`, with no diagnostic:

```typespec
model Item { a: string }
model Lookup<T> { name: string; ...Record<T>; }
model Ext<T> extends Array<T> {}
model M {
  lit: { a: string } | null;
  look: Lookup<{ a: string }> | null;
  ext: Ext<Item>;
}
```

The emitted schemas:

```yaml
lit: { anyOf: [{ type: object, properties: {} }, { type: null }] }
look:
  {
    anyOf:
      [{ type: object, additionalProperties: { $ref: Item } }, { type: null }],
  }
ext: { $ref: "#/components/schemas/ExtItem" }
ExtItem:
  { type: object, properties: {}, allOf: [{ type: object, properties: {} }] }
```

- `lit` lost its property `a` and its `required` list. Alone, `{ a: string }` has both.
- `look` lost `name` and `required`. Alone, `Lookup<{ a: string }>` has both.
- `ExtItem` is the empty object, so `ext` accepts `{}` and no array. `Ext<T> extends Array<T>` used without `null` gives the same schema.

## Root cause (source)

Not located. The first two types are complete without `| null`, so they lose their shape in the union branch of `typeToSchema` in `src/schema-emitter.ts`. `Ext<T>` loses its array elsewhere, because its own declaration is wrong.

## Fix

- [ ] A nullable property of an anonymous model, of a template instantiation or of an indexed model carries the full schema beside `{ type: "null" }`.
- [ ] A model that extends `Array<T>` or another array validates the same values as the array.
- [ ] Tests first: the three properties above, each asserted against the schema of the same type without `null`.

## To verify

`lit.anyOf[0]` has `properties.a`, `look.anyOf[0]` has `name`, and a document instance `ext: [{ a: "x" }]` validates against `ExtItem`.

---

💘 Generated with Crush
