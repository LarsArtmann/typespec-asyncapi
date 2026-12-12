## Symptom

Every `{placeholder}` of a channel address that has no matching `@parameter` definition is emitted with text nobody wrote. On master (`3b0be853`) this program:

```typespec
@channel("users/{userId}/events")
@publish
op publish(): Event;

model Event { id: string; }
```

emits `channels.users/{userId}/events.parameters` as `userId: { description: "Channel parameter: userId" }`. The 3.1.0 schema leaves every field of a parameter optional (`default`, `description`, `enum`, `examples`, `location`, `additionalProperties: false`), so the contract gains a sentence that only restates the parameter name. Same family as #317.

## Root cause (source)

`src/builders/shared-utils.ts:238`: `extractChannelParameters` writes `params[paramName] = { description: "Channel parameter: <name>" }` for every placeholder. `ensureChannel` (`src/builders/channel-builder.ts:53`) takes the result as is.

## Fix

- [ ] Emit the placeholder with no `description` when the spec gives none. A matching `@parameter` definition keeps supplying its own `description`, `default` and `examples`.
- [ ] Update `test/unit/shared-utils.test.ts`, `test/compliance/reusable-components.test.ts` and the golden file `test/golden/tag-rich.expected.yaml`.
- [ ] State it in the channel address parameters section of `website/src/content/docs/guides/reusable-components.md`.

## To verify

The program above emits `parameters: { userId: {} }` and the document still passes the AsyncAPI 3.1 schema.

---

💘 Generated with Crush
