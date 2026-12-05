## Symptom

An operation's `@doc`, `@summary` and `@tags` also appear on its channel. On 1.4.0 (`aa5191c4`) this program:

```typespec
@doc("Operation description")
@summary("Operation summary")
@tags(#["Events"])
@channel("events")
@publish
op send(): Event;
```

emits `channels.events` with `description: "Operation description"`, `summary: "Operation summary"` and `tags: [{ name: "Events" }]`, the same values as `operations.send`. A channel that carries its own documentation cannot be told apart from one that inherited an operation's text, and when several operations share a channel the first one wins. The tags also land in `info.tags`.

## Root cause (source)

`src/builders/operation-discovery.ts:121` to `:129` copy the Operation type's doc, summary and tags into `ctx.channelDocs`, `ctx.channelSummaries` and `ctx.channelTags`; `applyChannelDocs` (`src/builders/channel-builder.ts:98`) applies them to the channel.

## Fix

- [ ] Stop copying operation documentation onto the channel. If channel documentation should stay expressible on the operation, add an explicit form for it instead of the implicit copy.
- [ ] Regression test: an operation with `@doc`, `@summary` and `@tags` leaves its channel without them.
- [ ] Remove the importer's warning "Operation documentation may also appear on its channel" (`src/importer/graph.ts:222`).

## To verify

The program above emits `channels.events` without `description`, `summary` or `tags`.

---

💘 Generated with Crush
