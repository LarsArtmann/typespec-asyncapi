## Symptom

An operation that returns an array, a scalar or a `Record` emits a message whose payload points at a schema that does not exist, with no diagnostic. On 1.4.0 (`aa5191c4`), each with `@channel("c")` and `@publish`:

| Return type      | Emitted payload               | `components.schemas` keys |
| ---------------- | ----------------------------- | ------------------------- |
| `Item[]`         | `#/components/schemas/Array`  | `Item`                    |
| `string`         | `#/components/schemas/string` | `Item`                    |
| `string[]`       | `#/components/schemas/Array`  | `Item`                    |
| `Record<string>` | `#/components/schemas/Record` | `Item`                    |

The reference is named after the type's wrapper, not after a declaration.

## Root cause (source)

`src/builders/operation-discovery.ts:93` derives the payload schema name with `schemaNameForType(m) ?? nameOfType(m)`; for a non-model return type `nameOfType` yields the framework name (`Array`, `string`, `Record`), and `schemaNameForType` (`src/schema-ref.ts:28`) returns `null` for it. The schema emitter never declares those as named schemas, so the reference dangles.

## Fix

- [ ] Decide per shape: inline the payload schema (`items`, `additionalProperties`, scalar schema) or reject with a diagnostic.
- [ ] Add the shapes to the property-suite generators (see the test-gap issue) so the `$ref` invariant covers them.
- [ ] Revisit the importer's rejection "Messages must have a named or inline JSON object payload." (`src/importer/schema-adapter.ts`) once the emitter handles these shapes.

## To verify

The four programs emit a resolvable payload reference or a diagnostic, and no emitted document contains a `$ref` into a missing schema.

---

💘 Generated with Crush
