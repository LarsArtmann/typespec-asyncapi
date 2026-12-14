## Symptom

On master `51a071f3`, through the real compiler with `examples/simple` and this `tspconfig.yaml`:

```yaml
options:
  "@lars-artmann/typespec-asyncapi":
    version: 1.10
```

`tsp compile .` prints `Compilation completed successfully.` and writes:

```yaml
info:
  title: Generated API
  version: 1.1
```

`info.version` is the number 1.1. AsyncAPI 3.1 requires a string there, so the document fails its schema, and the version lost a zero on the way. Nothing reports it.

## Root cause (source), verified by reading

`assembleDocument` in `src/document-builder.ts` writes `options.version` as it arrives. YAML reads an unquoted `1.10` as the number 1.1, and the emitter option is typed `string` only on paper.

## Fix

- [ ] A number is written as text and reported once by the new warning `non-string-version`, whose message shows the value read and the quoted form to write.
- [ ] A value that is neither a string nor a number is ignored and reported; the version then comes from `@apiVersion` or is `1.0.0`.
- [ ] The option row of the reference page says it is the version of the document; it said "Target AsyncAPI specification version".

## To verify

The document of the spec above validates, and the compiler prints one warning.

---

💘 Generated with Crush
