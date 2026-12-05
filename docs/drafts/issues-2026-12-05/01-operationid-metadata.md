## Symptom

`@operationId` renames the operation in the emitted document, but everything attached to the Operation type is then looked up by the declaration name and silently lost: `@summary`, `@tags`, `@protocol` bindings, `@extension`, `@operationSecurity`, `@reply`, `@useOperationTrait`, `@externalDocs` and `@correlationId` on the operation. Only `@doc` survives.

Reproduced on 1.4.0 (`aa5191c4`): `@operationId("publishEvent")` on `op send(): Event` together with `@useOperationTrait("toString")` emits `operations.publishEvent` without `traits`; the same program without `@operationId` emits `operations.send.traits`.

The import CLI works around it: `src/importer/graph.ts:234` drops the summary with the warning "The emitter does not preserve operation summary when its ID differs from its declaration."

## Root cause (source)

- `src/builders/operation-builder.ts:28` `buildTypeNameLookup` keys the lookup by `nameOfType(type)`, the declaration name.
- `src/builders/operation-builder.ts:69` reads it with `op.opName`, the emitted name (`@operationId` when set, `src/builders/operation-discovery.ts:135`), so the lookup misses.
- `src/builders/types.ts:91` `operationOfType` uses the same declaration-name key. It backs the trait lookup (`src/builders/components-builder.ts:116`), the binding lookup (`src/builders/components-builder.ts:224`), external docs (`src/builders/external-docs-builder.ts:27`) and correlation IDs (`src/builders/message-builder.ts:76`).

## Fix

- [ ] Key the lookup by the effective name (`@operationId`, else the declaration name), or carry the Operation type on the discovered operation and read state by type.
- [ ] Regression test per metadata kind with a renamed operation.
- [ ] Remove the importer's summary warning and the limit bullet in `website/src/content/docs/reference/import-cli.md` once the emitter keeps the summary.

## To verify

A renamed operation emits the same `summary`, `tags`, `traits`, `bindings`, `security` and `reply` as the unnamed one.

---

💘 Generated with Crush
