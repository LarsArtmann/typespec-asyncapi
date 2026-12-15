---
title: Changelog
description: Release history for typespec-asyncapi.
head:
  - tag: meta
    attrs:
      property: og:image
      content: "https://typespec-asyncapi.lars.software/og/changelog.png"
  - tag: meta
    attrs:
      property: og:image:width
      content: "1200"
  - tag: meta
    attrs:
      property: og:image:height
      content: "630"
  - tag: meta
    attrs:
      property: og:image:alt
      content: "Changelog — typespec-asyncapi"
  - tag: meta
    attrs:
      name: twitter:image
      content: "https://typespec-asyncapi.lars.software/og/changelog.png"
---

The full changelog lives in the repository:

- [CHANGELOG.md on GitHub](https://github.com/LarsArtmann/typespec-asyncapi/blob/master/CHANGELOG.md)

## Recent releases

### 1.5.0 — 2026-12-15

- Emitted schemas stay true to the TypeSpec: a nullable property, an array, a model with an array or indexed base, a union with an `unknown` or unnamed variant, an enum member used as a type and a numeric enum each emit their full schema (#344, #345, #350, #352, #353, #355, #356).
- Operation parameters are messages (#332): a parameter that is not a channel parameter is a message of the operation, the return type is its reply, and `@reply` accepts the address of the reply channel.
- Documents carry no text that nobody wrote: servers, server variables, channel parameters and messages without a description have none (#317, #340, #341), and `info.description` falls back to the `@doc` of the service namespace (#315).
- New diagnostics: `unmapped-visibility` for a `@visibility` value without a mapping (#314), a warning for an unquoted `version` in `tspconfig.yaml` (#354), and a check for binding fields that must be a schema (#349). The registry holds 45 codes.
- The Import CLI imports messages that share one payload (#318), infers `type: object` (#316), keeps channel keys (#319), compiles a message over a scalar (#351), prints its version with `--version` (#324) and says what it rewrote (#329).
- The TypeSpec family moves to 1.18: the peer range of `@typespec/compiler` is `^1.18.0`.

### 1.4.1 — 2026-12-08

- Fixes: an operation whose `@operationId` differs from its declaration name keeps every decorator (#312); `@security` without a `scheme` object reports `missing-security-scheme`, and `@operationSecurity` reports `unknown-security-scheme` instead of leaving a dangling `$ref` (#310); array, scalar, record and tuple return types get an inline payload schema (#311).
- The property suite asserts that every emitted `$ref` resolves and generates the shapes that once produced dangling references (#325).

### 1.4.0 — 2026-12-05

- `typespec-asyncapi-import` generates TypeSpec from a local AsyncAPI 3.1 YAML or JSON document (#295): service and server metadata, send/receive operations and JSON object payloads, with a warning and its JSON Pointer for every field it skips or rewrites. See the [Import CLI reference](/reference/import-cli/).
- `@reusableServer` defines named servers in `components.servers`; every definition on a namespace is kept.
- `@correlationId` also applies to an operation, and `@externalDocs` attaches External Documentation Objects to operations, messages and `info.externalDocs`.
- `@message` accepts a raw `payload` with `schemaFormat` and emits the AsyncAPI 3.1 Multi Format Schema Object.
- Generated reference pages for [decorators](/reference/decorators/), [diagnostics](/reference/diagnostics/) and [emitter options](/reference/emitter-options/), kept in step with the source by a drift test.
- Fixes: a model with an indexer keeps it in the schema; `@encode` on a nullable property emits the encoded type; properties, channels, messages, operations, servers and schemas keep names like `constructor` or `toString`.

### 1.3.0 — 2026-11-21

- Releases publish to npm through trusted publishing (GitHub OIDC, #298): the tarball that passed the gate is the tarball that publishes, with provenance. 1.2.0 reached npm in the same pass.
- A CI failure opens or comments on one tracking issue and closes it once `master` is green again.
- Property tests pin the channel identity (`id ?? address`) and the one-message-per-variant expansion of a discriminated base return.
- End-to-end coverage for `@channel(address, id)` combined with `split-schemas`.

### 1.2.0 — 2026-11-19

- `@channel(address, id?)` separates channel identity from address (#291): distinct IDs describe separate connections at the same address, reusing an ID pairs send/receive operations at one address. Guarded by new `invalid-channel-id` and `conflicting-channel-address` errors.
- Operations returning a discriminated base model now emit one message per derived variant (#289), so subscribers see the concrete event types.
- The landing page gained a live playground: the real compiler and emitter run in the browser, no server involved.
- Fixes: user models shadowed by same-named stdlib types are no longer dropped (#286), stdlib instantiations no longer trigger `duplicate-schema-name` (#287), union-variant properties keep their literal value (#288), and templated channel addresses produce RFC-valid `$ref` URIs (#290).
- A generated brand pipeline (`pnpm run brand:generate` / `brand:check`) keeps every project identity artifact derived from one geometry definition.

### 1.1.0 — 2026-10-03

- Mixed `@typespec/http` programs now decide operation ownership from http's resolved route table, so bare REST operations no longer leak into the AsyncAPI document.
- Two diagnostics joined the surface: `bare-op-assumed-rest` and `bare-op-inference-deprecated`, and `event-op-in-service-namespace` now cites the concrete route.
- Deep bare-operation discovery works in arbitrarily nested namespaces.

### 1.0.0 — 2026-09-30

- Public API freeze under semver: 30 decorators, `EmitterOptions`, the output contract, and the `./shared` subpath.

## Current status

| Metric      | Value                                                                |
| ----------- | -------------------------------------------------------------------- |
| Version     | 1.5.0 (npm, `latest`)                                                |
| Test suite  | vitest, property-based tests, and an AsyncAPI 3.1.0 compliance suite |
| Coverage    | Gated at 75% per file                                                |
| Decorators  | 32                                                                   |
| Diagnostics | 45 codes (26 error + 19 warning)                                     |
| Protocols   | 22 (bindings auto-generated from `@asyncapi/specs`)                  |
| Examples    | 16 runnable projects, all CI-validated                               |
| Output      | Validates against official AsyncAPI 3.1.0 JSON Schema                |

## Where to go next

- [Contributing](/contributing/) — development setup
- [Architecture](/reference/architecture/) — how the emitter is put together
- [Related Tools](/related-tools/) — the surrounding ecosystem
