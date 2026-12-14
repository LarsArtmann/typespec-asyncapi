## Symptom

On master `90097a11`, with no diagnostic:

```typespec
@protocol(#{
  protocol: "ws",
  method: "POST",
  query: #{
    room: "general"
  }
})
op sendChatMessage(): DirectMessage;
```

This is `examples/websocket-chat/main.tsp:55`, and it emits

```yaml
query:
  room: general
bindingVersion: 0.1.0
```

The WebSocket binding 0.1.0 defines `query` and `headers` of a channel as schema objects that carry `properties`. `room: general` is not a schema, so a tool cannot read the query from the document. `headers` passes through the same way. Both the official schema and the official parser accept the document.

The same spec compiled with `tsp-asyncapi` 0.8.0 reports an invalid binding field and drops `query` (run for `docs/analysis/2026-12-13_tsp-asyncapi-comparison-evidence.md`).

## Root cause (source)

`src/constants/generated-bindings.ts` derives the field rule of both fields as `{ type: "any" }`, so `validateBindingFields` accepts every value, and the binding builders copy the configuration as it is written.

## Fix

- [ ] `query` and `headers` of a `ws` or `wss` channel binding must be a schema: an object with `properties`, `type` or `$ref`. Any other value reports a warning and is left out of the binding.
- [ ] The WebSocket example and the bindings guide write the schema form: `query: #{ type: "object", properties: #{ room: #{ type: "string", const: "general" } } }`.
- [ ] Tests for a valid schema, a name-to-value map and a value that is not an object.

## To verify

The example emits a `query` object with `properties`, and a name-to-value map reports the warning.

---

💘 Generated with Crush
