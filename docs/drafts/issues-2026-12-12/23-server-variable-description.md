## Symptom

A host variable that `variables` does not declare is emitted with text nobody wrote, and a declared value that is not an object is dropped. On master (`3b0be853`) this program:

```typespec
@server("broker", #{
  url: "{region}.example.test:{port}",
  protocol: "mqtt",
  variables: #{ port: "1883" },
})
namespace Shop;
```

emits `servers.broker.variables` as `region: { description: "Server variable: region" }` and `port: { description: "Server variable: port" }`. The first sentence restates the variable name, the second replaces the declared `1883`. The 3.1.0 schema leaves every field of a server variable optional (`default`, `description`, `enum`, `examples`, `additionalProperties: false`). Same family as #317 and #340.

## Root cause (source)

`src/builders/server-builder.ts:21`: `buildServerVar` returns `{ description: "Server variable: <name>" }` whenever the configured value is missing or not an object.

## Fix

- [ ] Emit no `description` for a host variable that `variables` does not declare.
- [ ] Take a string or number value as the variable's `default`.
- [ ] Update `test/compliance/prototype-named-keys.test.ts` and add a test for both cases.

## To verify

The program above emits `region: {}` and `port: { default: "1883" }`.

---

💘 Generated with Crush
