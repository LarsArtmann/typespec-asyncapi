## Symptom

On master `016cc401`, with no diagnostic:

```typespec
model Measurement is string[];

@channel("events")
op publishReading(): Measurement;
```

```yaml
components:
  messages:
    Measurement:
      payload: { $ref: "#/components/schemas/Measurement" }
```

`components.schemas` has no `Measurement`. The same happens when the model is a property type (`model Box { m: Measurement }`): the `$ref` dangles. The Import CLI writes exactly this shape for a message over an array payload, so an imported document does not round-trip.

The other array shapes are right: `model C extends Array<Item> {}` declares `C: { type: array, items: { $ref: "#/components/schemas/Item" } }`, and `D<T> extends Array<T>` used as `D<Item>` declares `DItem`.

## Root cause (source), verified by reading

The framework dispatches a named model with a numeric indexer and no template arguments to `arrayDeclaration`. The emitter's override returns `this.arraySchema(elementType)`, a bare value that is never declared, while `schemaNameForType` names the model and `refForNamedType` writes the `$ref`.

## Fix

- [ ] `arrayDeclaration` declares the schema under the model's name.
- [ ] A compliance test with an instance check, for the return type and for a property.
- [ ] An importer round-trip test for an array payload.

## To verify

`components.schemas.Measurement` is `{ type: array, items: { type: string } }` and `danglingRefs` is empty.

---

💘 Generated with Crush
