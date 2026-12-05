## Symptom

`@doc` on the service namespace is not emitted. On 1.4.0 (`aa5191c4`) this program emits `info` as `{ title: "Info", version: "1" }` with no `description`:

```typespec
@service(#{ title: "Info" })
@apiVersion("1")
@doc("Service description from the namespace")
namespace Info;
```

The only way to set `info.description` is the emitter `description` option, which lives in `tspconfig.yaml` rather than in the spec.

## Root cause (source)

`src/document-builder.ts:232`: `description: options.description`, with no fallback to the service namespace's `@doc`.

## Fix

- [ ] Use the service namespace `@doc` as the fallback for `info.description` when the option is unset.
- [ ] Document the precedence (option over `@doc`) on the emitter options page.

## To verify

The program above emits `info.description: "Service description from the namespace"`, and the option still wins when both are present.

---

💘 Generated with Crush
