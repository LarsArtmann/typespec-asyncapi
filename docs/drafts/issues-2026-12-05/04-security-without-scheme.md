## Symptom

`@security` takes `{ name, scheme }` (`lib/main.tsp:37`). Two wrong shapes behave differently on 1.4.0 (`aa5191c4`), both with `@operationSecurity(#{ name: "x" })` on an operation:

- `@security(#{ name: "x" })` emits `operations.send.security` with `{ $ref: "#/components/securitySchemes/x" }` and no `components.securitySchemes` at all, with zero diagnostics: a dangling reference in a document that passes schema validation.
- `@security(#{ name: "x", type: "http", scheme: "bearer" })` (the scheme fields written inline) reports `invalid-security-scheme-type: Unsupported security scheme type 'undefined'`, a type the user never wrote, and emits neither the scheme nor the requirement.

## Root cause (source)

- `src/builders/security-builder.ts:16` stores `secData.scheme` under `secData.name` without checking that a scheme object exists.
- `src/builders/operation-builder.ts:96` to `:99` build the operation requirement from the name alone, so the reference is emitted although the scheme is not.
- `src/minimal-decorators.ts:180` validates the scheme type and reports `undefined` when the `scheme` key is missing.

## Fix

- [ ] Report a diagnostic when `scheme` is missing or is not an object, naming the expected shape.
- [ ] When the scheme fields are written inline, say that they belong inside `scheme`.
- [ ] Emit the operation requirement only when the scheme was registered.
- [ ] Regression tests for both shapes.

## To verify

Both programs fail compilation with a diagnostic that names `scheme`, and no emitted document contains a `$ref` into a missing `securitySchemes` entry.

---

💘 Generated with Crush
