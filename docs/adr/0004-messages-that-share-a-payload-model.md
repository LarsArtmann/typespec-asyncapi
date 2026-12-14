# ADR 0004: A message is a model, and messages that share a payload model extend it

**Status:** Decided 2026-12-13 as the answer to the RFC request of issue #318. The importer part landed on 2026-12-14.

**Date:** 2026-12-13

## Context

This emitter treats a message as a model. `@message` attaches the metadata of a message (content type, title, description, headers, correlation ID, examples) to a model, the message key is the model name or its `@messageId`, and the payload of the message is a reference to the schema of that model.

AsyncAPI 3.1 keeps the identity of a message apart from its payload schema. Two messages such as `UserCreated` and `UserDeleted` can both carry the schema `User` and differ in their content type, headers or correlation ID. A contract of that shape is ordinary, and it does not import today: the Import CLI rejects it with "Multiple messages sharing one payload model are not supported." (`src/importer/schema-adapter.ts`).

Issue #318 asks for a way to declare a message apart from its payload, for example a decorator on a message model that names the payload schema, or message metadata on the message reference of an operation.

## What works today

The emitter already has the concept this needs: inheritance. A model that extends another model and adds no property is a message of its own whose payload is the base model:

```typespec
model User {
  id: string;
  name: string;
}

@message(#{ contentType: "application/json" })
model UserCreated extends User {}

@message(#{ contentType: "application/avro" })
model UserDeleted extends User {}

@channel("users")
@publish
op created(): UserCreated;

@channel("users")
@publish
op deleted(): UserDeleted;
```

Compiled at `3ee4c987`, this emits two messages, `UserCreated` and `UserDeleted`, each with its own content type and a payload reference to its own schema, and the two schemas are the same composition:

```json
{
  "type": "object",
  "properties": {},
  "allOf": [{ "$ref": "#/components/schemas/User" }]
}
```

The document passes the AsyncAPI 3.1.0 schema.

## Decision

1. **No new decorator.** A message stays a model. Messages that share one payload model are models that extend the payload model and add no property; the metadata of each message stays on its `@message`. The shared schema is declared once.
2. **The payload reference goes through `allOf`.** That is how this emitter expresses every inheritance (`model Derived extends Base`), and in JSON Schema 2020-12, the dialect of AsyncAPI 3.1, a single `allOf` member is the referenced schema. A direct reference to the shared schema is not introduced.
3. **The Import CLI lifts its rejection.** A document with several messages over one schema imports as several models that extend that schema, each with the `@message` metadata of its message.
4. **The pattern is documented** in the messages guide and in the domain language.

## Alternatives considered

- **A decorator that names the payload schema** on an empty model, for example `@payload(User) model UserCreated;`: the payload would reference `User` directly. It adds a public decorator for one shape of contract, and the public API is frozen under semver, so the decorator would stay forever. It also introduces a model that is a message but not a schema, a new concept in the schema emitter. Not chosen now. It stays possible later without breaking the pattern above, if a consumer shows that it cannot follow `allOf`.
- **Message metadata on the operation**, for example a per-operation configuration of the message that an operation returns: one model would mean different messages on different operations, and a message could not be reused through `components.messages`. Rejected.
- **A spread of the payload model**, `model UserCreated { ...User }`: that copies the properties, so the schema is written twice and the two copies diverge when one changes. It is not sharing.

## Consequences

- The public API does not change, and the rule uses inheritance, which the emitter documents already.
- The payload of such a message is not a direct reference to the shared schema. A tool that does not compose `allOf` sees an object without properties, the same as for every other model that extends a base model.
- An imported contract keeps its message keys, names and content types, and gains one model per message and one model for the shared schema.

## Open work

- [x] The messages guide explains the pattern (the schemas guide, under inheritance).
- [x] The domain language states the rule in its entry for Message.
- [x] The Import CLI imports several messages over one schema; the row of the "Rejected input" table goes. Done on 2026-12-14: a message keyed like the schema is the model and the others extend it, and several messages over a schema that is not an object are rejected.
- [x] Issue #318 is closed (2026-12-14).
