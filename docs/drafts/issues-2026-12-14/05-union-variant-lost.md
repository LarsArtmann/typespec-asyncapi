## Symptom

On master `ff8f63fb`, with no diagnostic:

```typespec
model Item { id: string }
@channel("c1") op anonNull(): { x: string } | null;
@channel("c2") op tupleNull(): [string, int32] | null;
@channel("c3") op literalNull(): "a" | null;
@channel("c4") op literals(): "a" | "b";
@channel("c5") op anonAnon(): { a: string } | { b: int32 };
@channel("c6") op anonNamed(): { x: string } | Item;
```

The payloads of the emitted messages:

```yaml
anonNull: { type: null }
tupleNull: { type: null }
literalNull: { type: null }
literals: {}
anonAnon: {}
anonNamed: only the message Item
```

`{ x: string } | null` rejects every object, `"a" | "b"` accepts every value, and `{ x: string } | Item` has lost the anonymous model. A parameter behaves the same (`op anon(m: { x: string } | null)`). As a property of a model, each of these unions is emitted right.

## Root cause (source), verified by reading

- `namedModelTypes` in `src/builders/shared-utils.ts` keeps only the variants that have a name. When one variant is named (`null`, `Item`), the unnamed ones are dropped and never reach a payload.
- When no variant is named, `resolveMessagesOf` inlines the union through `inlineSchemaOf`, and that path writes `{}` for a union of literals or of anonymous models.

## Fix

- [ ] Every variant of a union reaches the document: one message per variant, or one message whose payload is the schema of the union.
- [ ] A union of literals is an `enum`, as it is on a property.
- [ ] Tests for a return type and for a parameter, and an instance check with AJV (`"a"` and `null` validate, `"c"` fails).

## To verify

`components.messages.literals.payload` has `enum: [a, b]`.

---

💘 Generated with Crush
