## Symptom

The emitter uses the model as the message identity: `@message` attaches to a model, so two messages with the same payload but different metadata cannot be expressed. `typespec-asyncapi-import` therefore rejects such documents with "Multiple messages sharing one payload model are not supported." (`src/importer/schema-adapter.ts:187`).

## Why

AsyncAPI 3.1 keeps message identity (`components.messages` key, `name`, `title`, `contentType`, `correlationId`, headers) separate from the payload schema. A contract with `UserCreated` and `UserDeleted` over one `User` schema is ordinary and does not import.

## Proposal

- [ ] Let a message be declared separately from its payload, for example a decorator on a message model that names the payload schema, or message metadata on the operation's message reference.
- [ ] Lift the importer restriction once the emitter can express it, and update the "Rejected input" table in `website/src/content/docs/reference/import-cli.md`.

## To verify

Two operations exchange `UserCreated` and `UserDeleted` over one `User` schema with distinct `contentType`; both appear in `components.messages` with a `$ref` to the same schema.

---

💘 Generated with Crush
