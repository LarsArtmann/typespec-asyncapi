## Symptom

`typespec-asyncapi-import` requires every named schema to resolve to exactly one non-null `type` and turns a nested schema without `type` into `unknown` (1.4.0, `aa5191c4`):

- A `components.schemas` entry without `type`, common in hand-written JSON Schema, stops the whole import with "A named schema requires a supported, explicit non-null type."
- A nested property such as `nested: { properties: { id: { type: string } }, required: [id] }` imports as `nested?: unknown`. The nested object and its required list are gone; a warning tells the user to add `type: object`.

## Root cause (source)

`src/importer/schema-adapter.ts:174` holds the rejection; `:243` returns `{}` for a schema without a type (`return type === undefined ? {} : { type };`); the warning text is at `:321`.

## Fix

- [ ] When a schema object has `properties`, `required` or `additionalProperties` and no `type`, treat it as `type: object` and keep the keywords. The `@typespec/openapi3` converter already infers an object from `properties`.
- [ ] Keep the explicit-type rejection for schemas that carry neither a type nor object keywords.
- [ ] Update the Requirements bullet in `website/src/content/docs/reference/import-cli.md` and the drift tests.

## To verify

Both documents import with their properties intact, and the round-trip suite asserts the nested object.

---

💘 Generated with Crush
