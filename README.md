<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/LarsArtmann/typespec-asyncapi/master/assets/brand/lockup-horizontal-dark.svg">
    <img src="https://raw.githubusercontent.com/LarsArtmann/typespec-asyncapi/master/assets/brand/lockup-horizontal-light.svg" alt="TypeSpec emits AsyncAPI" width="352" height="54">
  </picture>
</p>

<h1 align="center">TypeSpec AsyncAPI Emitter</h1>

<p align="center"><strong>Define your event-driven API in TypeSpec. Generate validated AsyncAPI 3.1 specifications.</strong></p>

<p align="center">
<a href="https://github.com/LarsArtmann/typespec-asyncapi/actions/workflows/ci.yml"><img src="https://github.com/LarsArtmann/typespec-asyncapi/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
<a href="https://www.npmjs.com/package/@lars-artmann/typespec-asyncapi"><img src="https://img.shields.io/npm/v/@lars-artmann/typespec-asyncapi" alt="npm"></a>
<a href="https://www.npmjs.com/package/@lars-artmann/typespec-asyncapi"><img src="https://img.shields.io/bundlephobia/minzip/@lars-artmann/typespec-asyncapi" alt="npm bundle size"></a>
<a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="License: MIT"></a>
</p>

<p align="center">
<a href="https://img.shields.io/badge/AsyncAPI-3.1.0-blue"><img src="https://img.shields.io/badge/AsyncAPI-3.1.0-blue" alt="AsyncAPI 3.1"></a>
<a href="https://img.shields.io/badge/Protocols-22-blue"><img src="https://img.shields.io/badge/Protocols-22-blue" alt="Protocols"></a>
</p>

<p align="center">
<a href="https://typespec-asyncapi.lars.software">Documentation</a> · <a href="https://www.npmjs.com/package/@lars-artmann/typespec-asyncapi">npm Package</a>
</p>

---

A TypeSpec emitter that transforms TypeSpec service definitions into [AsyncAPI 3.1](https://www.asyncapi.com/) specifications. Define your event schemas, channels, and operations in TypeSpec, then generate standards-compliant AsyncAPI YAML or JSON.

For teams building event-driven APIs who want a **typed, validated, protocol-aware** AsyncAPI source of truth instead of hand-written YAML. Every byte of output is validated against the official AsyncAPI 3.1.0 JSON Schema (AJV) across a 300+-test compliance suite; all 19 protocol bindings are auto-generated from `@asyncapi/specs` with version auto-injection, field-level validation, and placement checking.

## Why this emitter

| Capability             | This emitter                                                                                           | `tsp-asyncapi` 0.8.0 (checked 2026-12-13)                                                                     |
| ---------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| AsyncAPI version       | 3.1.0, validated with AJV in the test suite                                                            | 3.1.0                                                                                                         |
| Protocols and bindings | 22 protocol names; binding rules for 19 of them generated from `@asyncapi/specs`                       | 13 protocols with dedicated decorators plus a generic `@binding`; field rules kept in TypeScript source files |
| Reusable components    | Traits, parameters, correlation IDs and bindings declared with decorators, into 7 `components.*` slots | No traits; the emitter writes parameter, correlation ID and binding components itself                         |
| Multi-file output      | `split-schemas` writes one file per schema and rewrites `$ref`                                         | One AsyncAPI document; `.proto` or `.avsc` payload files with the Protobuf and Avro previews                  |
| `@typespec/versioning` | `info.version` taken from the versioned enum                                                           | Not supported (its README lists it as TBD)                                                                    |
| Generic models         | `Page<User>` becomes `PageUser`                                                                        | `Page<string>` becomes `PageString`                                                                           |
| `x-` spec extensions   | `@extension` on the root, operations and messages                                                      | `@extension` on `info`, channels, operations and messages                                                     |
| Payload formats        | JSON Schema                                                                                            | JSON Schema, plus Protobuf and Avro payloads as preview features                                              |
| Output validation      | AJV against the official AsyncAPI 3.1.0 JSON Schema, in the compliance suite under `test/compliance/`  | The official `@asyncapi/parser`, in its test suite                                                            |
| Compile-time checks    | Diagnostics only, no linter rule set                                                                   | Diagnostics and a TypeSpec linter rule set                                                                    |
| Import existing specs  | `typespec-asyncapi-import` generates a TypeSpec starting point from AsyncAPI 3.1 YAML or JSON          | No importer in 0.8.0                                                                                          |
| Architecture           | Built on `@typespec/asset-emitter`                                                                     | Direct AST traversal, no emitter framework                                                                    |
| Documentation site     | Astro Starlight site in `website/`                                                                     | VitePress site in English and Traditional Chinese                                                             |

The `tsp-asyncapi` column states what npm 0.8.0 (published 2026-10-12) does at commit `44e2aee1f1` of [`marvin-hsu/tsp-asyncapi`](https://github.com/marvin-hsu/tsp-asyncapi), read on 2026-12-13. Both emitters compiled the same six specs, each written with the decorators its documentation declares, and every emitted document passed the official AsyncAPI 3.1.0 JSON Schema and the official AsyncAPI parser. Sources, runs and open points: [the evidence record](docs/analysis/2026-12-13_tsp-asyncapi-comparison-evidence.md).

## Who is this for?

- **Event-driven API architects** who maintain AsyncAPI documents across Kafka, MQTT, and WebSocket fleets and watch hand-written YAML drift from the real schemas within a week.
- **Platform engineers** who need spec compliance enforced in CI — output validated against the official AsyncAPI 3.1.0 JSON Schema on every build, not eyeballed in review.
- **Backend teams already using TypeSpec** for OpenAPI/REST who want one modeling language and one `tsp compile` for the async half of their system.
- **Tech leads fighting documentation rot** — schemas, examples, security schemes, and protocol bindings that regenerate from source instead of aging in a wiki.

## When NOT to use this

Skip this emitter if:

- You need **AsyncAPI 2.x output** — this emitter targets AsyncAPI 3.x only. Tooling locked to 2.6 (older AsyncAPI Studio releases, some code generators) cannot consume 3.1 documents; reach for a 2.6-targeted authoring workflow instead.
- You want **runtime broker administration** — this generates specification documents; it does not create topics or queues, deploy brokers, or validate live traffic. Use infrastructure-as-code tools for that.
- Your team will not adopt **TypeSpec as the source of truth** — a generator whose input is maintained separately from the code it describes just adds a second document to drift. Keep a linter (Spectral) on hand-written YAML instead.
- You want **a long-track-record tool** — 1.0.0 freezes the decorator signatures, emitter options, and output contract, but the project is younger than the official TypeSpec emitters; pin exact versions and watch the [changelog](CHANGELOG.md) if that matters to you.

## Installation

```bash
pnpm add @lars-artmann/typespec-asyncapi @typespec/compiler
```

`@lars-artmann/typespec-asyncapi` is the scoped npm package; the emitter is loaded by the `tsp` compiler via `tspconfig.yaml`:

```yaml
emit:
  - "@lars-artmann/typespec-asyncapi"
options:
  "@lars-artmann/typespec-asyncapi":
    file-type: yaml
```

## Quick Start

Create a TypeSpec file (`api.tsp`):

```typespec
import "@lars-artmann/typespec-asyncapi";
using TypeSpec.AsyncAPI;

@service(#{ title: "MyAPI" })
namespace MyAPI;

model Event {
  id: string;
  timestamp: utcDateTime;
}

@channel("events")
@publish
op publishEvent(): Event;
```

Generate AsyncAPI:

```bash
npx tsp compile api.tsp
```

Output (`tsp-output/@lars-artmann/typespec-asyncapi/asyncapi.yaml`):

```yaml
asyncapi: 3.1.0
info:
  title: MyAPI
  version: 1.0.0
channels:
  events:
    address: events
    messages:
      Event:
        $ref: "#/components/messages/Event"
operations:
  publishEvent:
    action: send
    channel:
      $ref: "#/channels/events"
    messages:
      - $ref: "#/channels/events/messages/Event"
components:
  messages:
    Event:
      name: Event
      contentType: application/json
      title: Event
      payload:
        $ref: "#/components/schemas/Event"
  schemas:
    Event:
      properties:
        id:
          type: string
        timestamp:
          format: date-time
          type: string
      type: object
      required:
        - id
        - timestamp
```

## Import an existing AsyncAPI description

```sh
pnpm add -D @typespec/openapi3@^1.19.0
pnpm exec typespec-asyncapi-import asyncapi.yaml --output-dir imported
```

The importer uses `@typespec/openapi3` to convert schemas. You do not need it to emit AsyncAPI from TypeSpec.

The importer accepts local AsyncAPI 3.1 YAML or JSON and writes `imported/main.tsp` without overwriting an existing file. It supports document-local references, basic service and server metadata, send/receive operations, and JSON object message payloads. Use `--namespace` to override the generated namespace. Review the warnings and compare the re-emitted contract with the original; bindings, traits, security, and replies are not imported.

## Features

### 32 Decorators

**Core messaging**

| Decorator                      | Target    | Purpose                                   |
| ------------------------------ | --------- | ----------------------------------------- |
| `@channel(address, id?)`       | Operation | Defines a channel address and optional ID |
| `@publish` / `@subscribe`      | Operation | Marks operation as send / receive         |
| `@reply(replyModel, address?)` | Operation | Operation reply with message reference    |

`@channel` uses the address as the channel ID when the second argument is omitted. Use distinct IDs to describe connections at the same address with different handshake bindings, such as `@channel("/v1/realtime", "conversation")` and `@channel("/v1/realtime", "transcription")`. Reuse an ID to pair send and receive operations at the same address. Empty IDs, conflicting addresses for one ID, an address of whitespace only and a control character in the address or the ID are reported as errors; an ID may contain spaces.

**Servers**

| Decorator                 | Target    | Purpose                                                |
| ------------------------- | --------- | ------------------------------------------------------ |
| `@server(name, config)`   | Namespace | Defines server (url, protocol, description, variables) |
| `@useChannelServer(name)` | Operation | Binds a channel to a specific server                   |

**Messages**

| Decorator                  | Target                | Purpose                                                      |
| -------------------------- | --------------------- | ------------------------------------------------------------ |
| `@message(config)`         | Model                 | Message metadata (title, contentType, description, examples) |
| `@messageId(id)`           | Model                 | Overrides auto-generated message key                         |
| `@header(name, value?)`    | Model / ModelProperty | Defines message headers                                      |
| `@correlationId(location)` | Model                 | Correlation ID runtime expression for message tracing        |

**Protocols & bindings**

| Decorator                        | Target                        | Purpose                                                       |
| -------------------------------- | ----------------------------- | ------------------------------------------------------------- |
| `@protocol(config)`              | Operation / Model             | Protocol-specific config at spec-correct placements           |
| `@bindings(config)`              | Operation / Model / Namespace | Generic protocol bindings (auto-versioned, placement-checked) |
| `@reusableBinding(name, config)` | Namespace                     | Declares a reusable binding                                   |
| `@useBinding(name)`              | Operation / Model / Namespace | References a reusable binding                                 |
| `@useChannelBinding(name)`       | Operation                     | References a reusable channel binding                         |

**Security**

| Decorator                    | Target                | Purpose                                                              |
| ---------------------------- | --------------------- | -------------------------------------------------------------------- |
| `@security(config)`          | Operation / Namespace | Declares security schemes (`oauth2`, `httpApiKey`, `scramSha512`, …) |
| `@operationSecurity(config)` | Operation             | Attaches security requirements to one operation                      |

**Document metadata**

| Decorator                          | Target                                        | Purpose                                                             |
| ---------------------------------- | --------------------------------------------- | ------------------------------------------------------------------- |
| `@apiVersion(version)`             | Namespace                                     | Sets `info.version`                                                 |
| `@defaultContentType(type)`        | Namespace                                     | Sets `defaultContentType` on document root                          |
| `@operationId(id)`                 | Operation                                     | Overrides auto-generated operation key                              |
| `@jsonSchemaExtension(key, value)` | Model / ModelProperty / Union / Enum / Scalar | Arbitrary JSON Schema keywords, repeatable                          |
| `@extension(key, value)`           | Namespace / Operation / Model                 | AsyncAPI `x-` spec extensions (root / operation / message objects)  |
| `@tags(value)`                     | Model / Operation / Namespace                 | Tags (strings or rich `#{name, description, externalDocs}` objects) |

**Reusable components** (`components.*` slots — traits, parameters, correlation IDs)

| Decorator                                | Target    | Purpose                                                         |
| ---------------------------------------- | --------- | --------------------------------------------------------------- |
| `@operationTrait(name, config)`          | Namespace | Declares `components.operationTraits` entry                     |
| `@useOperationTrait(name)`               | Operation | References an operation trait                                   |
| `@messageTrait(name, config)`            | Namespace | Declares `components.messageTraits` entry                       |
| `@useMessageTrait(name)`                 | Model     | References a message trait                                      |
| `@parameter(name, config)`               | Namespace | Declares `components.parameters` for channel address templating |
| `@reusableCorrelationId(name, location)` | Namespace | Declares `components.correlationIds` entry                      |
| `@useCorrelationId(name)`                | Model     | References a reusable correlation ID                            |

Decorators accept both `{}` (model expression) and `#{}` (value literal) syntax.

### 19 Protocol Bindings

All protocols auto-generated from `@asyncapi/specs/bindings/`:

| Protocol                                                                                                 | Binding Version | Highlights                                                                          |
| -------------------------------------------------------------------------------------------------------- | --------------- | ----------------------------------------------------------------------------------- |
| Kafka                                                                                                    | 0.5.0           | Channel (topic, partitions, replicas), Operation (groupId, clientId), Message (key) |
| AMQP                                                                                                     | 0.3.0           | Channel (exchange, queue), Operation (priority, deliveryMode), Message              |
| MQTT                                                                                                     | 0.2.0           | Server (clientId, cleanSession, lastWill), Operation (qos, retain)                  |
| HTTP                                                                                                     | 0.3.0           | Operation (method, query), Message (headers)                                        |
| WebSocket                                                                                                | 0.1.0           | Channel (method, query, headers). `ws`/`wss` normalized                             |
| AMQP1, AnypointMQ, GooglePubSub, IBMMQ, JMS, Mercure, NATS, Pulsar, Redis, ROS2, SNS, Solace, SQS, STOMP | Per spec        | All auto-generated with field-level validation                                      |

Binding versions are auto-injected when omitted. Protocol aliases (`websocket`→`ws`) are normalized automatically. Binding placement is validated against the spec (e.g., Kafka channel bindings on a message trigger a `misplaced-binding` warning).

### Schema Generation

Every TypeSpec scalar maps to the correct JSON Schema type and format (int8-64, uint8-64, float32/64, decimal, dateTime, duration, bytes, url, and more). Named models, enums, and scalars use `$ref` for clean component reuse. Inheritance, unions, tuples, records, and multi-message operations are all supported.

When an operation returns a model with `@discriminator`, its derived variants become separate channel and operation messages, including variants below intermediate base models. Overlapping union members are deduplicated, and each variant keeps its `@messageId`. Models without a discriminator and discriminated models without variants keep their existing behavior. An explicit `@publish(MessageModel)` still overrides discovery.

**Operation parameters are messages.** A parameter that names a `{placeholder}` of the operation's channel address (`orderId` for `orders/{orderId}`) is a channel parameter and stays one. Every other parameter is a message parameter: `operations.<op>.messages` lists one message per message parameter, in declaration order, each resolved like a return type — a declared model is a `$ref` keyed by its name or `@messageId`, a discriminated base model expands to one message per derived variant, and any other type (an array, scalar, record, tuple, anonymous model or union) is an inline payload keyed by the operation and parameter name (`op publish(data: string[]): void` gives the message `publishData`). The return type then becomes the reply (`operations.<op>.reply.messages`). This is a behaviour change: operations with parameters used to list only their return type.

**Constraint decorators** are fully mapped: `@minValue`, `@maxValue`, `@minValueExclusive`, `@maxValueExclusive`, `@minLength`, `@maxLength`, `@pattern`, `@format`, `@minItems`, `@maxItems`, `#deprecated`, `@summary` (→`title`), `@example` (→`examples`), and `@visibility` (→`readOnly`/`writeOnly`) all produce the correct JSON Schema keywords.

**`@jsonSchemaExtension(key, value)`** attaches arbitrary JSON Schema keywords (`x-` extensions, `multipleOf`, vendor keywords) to any Model, ModelProperty, Union, Enum, or Scalar — inline and as `$ref` siblings. Repeatable; the outermost same-key application wins; object/array values use `#{}` / `#[]` literals.

**`@extension("x-...", value)`** attaches AsyncAPI specification extensions: namespace targets extend the document root, operations the operation object, models the message object. Keys must start with `x-`.

**`@encodedName("application/json", "wireName")`** (core TypeSpec decorator) renames properties on the wire: `properties` keys, `required` entries, and `discriminator` values all use the encoded name, with MIME-subtype resolution handled by the compiler.

**Generic models** get stable, argument-derived schema names: `Page<User>` becomes `components.schemas.PageUser`, `Box<int32>` becomes `BoxInt32`, and `Page<Page<User>>` becomes `PagePageUser` (each argument's name with its first letter capitalized, applied recursively). Unspeakable instantiations — anonymous or literal arguments like `Box<{ x: string }>` — are inlined instead of referenced, and `Record<string, T>` maps to `{ type: "object", additionalProperties }`. A model named `PageUser` colliding with an instantiation `Page<User>` triggers a `duplicate-schema-name` warning.

### Multi-File Output

```bash
pnpm dlx tsp compile api.tsp --emit @lars-artmann/typespec-asyncapi --option @lars-artmann/typespec-asyncapi.split-schemas=true
```

Splits schemas into individual files under `schemas/` with all `$ref` pointers rewritten to external paths.

### Versioning

Integrates with [`@typespec/versioning`](https://github.com/microsoft/typespec/tree/main/packages/versioning):

```typespec
import "@typespec/versioning";
using TypeSpec.Versioning;

@versioned(Versions)
namespace MyAPI;

enum Versions { v1: "1.0.0", v2: "2.0.0"; }
```

The emitter reads the latest version enum value for `info.version`. Precedence: emitter `version` option > `@apiVersion` decorator > `@versioned` enum > `"1.0.0"`.

### Mixing with OpenAPI (REST + Events)

One TypeSpec program can serve both contracts: `@typespec/http` + `@typespec/openapi3`
emit the REST document, this emitter emits the event document. Ownership is
decided by `@typespec/http`'s resolved route table, so the two never collide:

```typespec
import "@typespec/http";
import "@lars-artmann/typespec-asyncapi";
using TypeSpec.Http;
using TypeSpec.AsyncAPI;

model HealthStatus { status: string; }
model OrderShipped { orderId: string; }

// REST operations live under the @service namespace: http routes them,
// openapi3 publishes them, this emitter keeps them out of the event document.
@service(#{title: "Backend"})
@route("/api/v1")
namespace Rest {
  // This emitter reports every REST operation it leaves out of the event
  // document. Suppress the report on operations that are REST on purpose.
  #suppress "@lars-artmann/typespec-asyncapi/bare-op-assumed-rest" "REST, not an event"
  @get op healthcheck(): HealthStatus;
}

// Event operations live outside the @service subtree, with an AsyncAPI server.
@TypeSpec.AsyncAPI.server("production", #{
  url: "events.example.com",
  protocol: "wss",
})
namespace Events {
  @subscribe op orderShipped(): OrderShipped;
}
```

The recommended layout is the one above: **REST under `@service`, events
outside it**. When an event operation ends up inside the `@service` namespace
anyway, the emitter warns (`event-op-in-service-namespace`) because http
phantom-routes it as a REST endpoint (verb-less operations default to GET) —
that collision is what causes `duplicate-operation` errors in mixed programs
(see [#252](https://github.com/LarsArtmann/typespec-asyncapi/issues/252)).

**Intentional exceptions stay silent:** if the nearest AsyncAPI server uses the
`http`/`https` protocol, the operation is treated as a deliberate
AsyncAPI-over-HTTP channel (webhooks over REST) and no warning fires.

Bare operations (no `@publish`/`@subscribe`/`@channel`) that http routes are
excluded from the event document, and each one is reported with a
`bare-op-assumed-rest` warning that cites the exact route. The report is not a
classification to override: a suppressed operation stays out of the document.
Suppress it on an operation that is REST on purpose:

```typespec
#suppress "@lars-artmann/typespec-asyncapi/bare-op-assumed-rest" "REST on purpose"
op getThing(): string;
```

**Deprecation:** when the route table is unreadable and ownership must be
inferred from namespace geometry, a `bare-op-inference-deprecated` warning
fires — this inference is removed in 2.0. Explicit decoration
(`@publish`/`@subscribe`/`@channel`) always wins and never warns.

Full guide: [Mixing with OpenAPI](https://typespec-asyncapi.lars.software/guides/mixing-with-openapi/).

### Validation

The emitter provides 45 compile-time diagnostics (26 error + 19 warning) that catch invalid configurations before they reach your AsyncAPI output — unsupported protocols, invalid binding versions, missing channel paths, malformed server URLs, and more.

### Rigor

- **More than 1700 tests** (vitest), including a **compliance suite of more than 450 tests** that validates every output against the official AsyncAPI 3.1.0 JSON Schema via AJV
- **More than 95% line coverage** (gated at 75% minimum per file in CI)
- **Zero code clones** (jscpd, 0% threshold enforced in CI)
- **Strict TypeScript** — zero `any`, `noUncheckedIndexedAccess`, type-aware ESLint (`strictTypeChecked`) with zero errors and zero warnings
- Real-world regression guards: canonical AsyncAPI specs (Streetlights MQTT, WebSocket Chat, Sensor IoT, Enterprise Notifications) and adapted model patterns from real GitHub projects compile and validate on every CI run

## Architecture

This emitter is built on the official `@typespec/asset-emitter` framework ("EFv1"). That framework gives us declaration scoping, reference resolution, and cycle handling for free — but it is intentionally thin: schema assembly happens in our own table-driven pipeline.

**Honest trade-off:** the asset-emitter is an undocumented internal API of the TypeSpec compiler. Major compiler releases can change it. We contain this risk in three ways:

1. `generateSchemas()` in `src/schema-generator.ts` is the single `@typespec/asset-emitter` import seam — everything downstream is plain compiler AST types.
2. The compliance suite + golden files pin exact output, so any framework drift breaks CI loudly, not silently.
3. A direct-AST emitter (framework-free) is a planned internal rewrite with no release date; the schema-emitter surface is small enough that the migration is bounded, and the output stays locked by golden files.

If you evaluate emitters on architecture, the deciding fact is output: every document this emitter ships validates against the AsyncAPI 3.1.0 JSON Schema.

## Examples

Seventeen runnable examples live in [`examples/`](./examples/) — every one compiles with zero diagnostics and its output validates against the official AsyncAPI 3.1.0 JSON Schema in CI. Start with [`streetlights-mqtt`](./examples/streetlights-mqtt/) (the canonical AsyncAPI example), then see [`kafka-orders`](./examples/kafka-orders/) (bindings + security), [`websocket-chat`](./examples/websocket-chat/) (headers + correlation), [`reusable-components`](./examples/reusable-components/) (traits, parameters, reusable bindings), and [`split-schemas`](./examples/split-schemas/) (multi-file output).

### Kafka with Bindings

```typespec
@server("production", #{
  url: "broker.example.com:9092",
  protocol: "kafka",
  description: "Production Kafka broker",
})
namespace Orders;

model Order { id: string; }

@channel("orders")
@protocol(#{
  protocol: "kafka",
  partitions: 3,
  replicationFactor: 2,
})
@publish
op publishOrder(): Order;
```

### Security

```typespec
@security(#{
  name: "oauth2",
  scheme: #{
    type: "oauth2",
    flows: #{
      clientCredentials: #{
        tokenUrl: "https://auth.example.com/oauth/token",
        availableScopes: #{ read: "Read access", write: "Write access" }
      }
    }
  }
})
namespace SecureAPI;
```

### Reply Pattern

```typespec
model Order { id: string; }
model OrderConfirmation { orderId: string; }

@channel("orders")
@publish
@reply(OrderConfirmation, "orders/replies")
op placeOrder(order: Order): OrderConfirmation;
```

The `order` parameter is the request and the return type is the response: `operations.placeOrder.messages` lists `Order`, and `operations.placeOrder.reply.messages` lists `OrderConfirmation` once — the `@reply` model comes first, and a message that the return type names again is not repeated. The second argument of `@reply` says where the reply goes: a runtime expression such as `$message.header#/replyTo` becomes `reply.address.location`, and any other value is the address of the channel the reply goes to — `orders/replies` becomes `reply.channel`, a `$ref` to a channel of that address that carries the reply message. A value that starts with `$` but is no runtime expression is an error (`invalid-reply-address`). Without `@reply` the return type alone is the reply; an operation that returns `void` and has no `@reply` has no `reply` object.

## Development

```bash
git clone https://github.com/LarsArtmann/typespec-asyncapi
cd typespec-asyncapi
pnpm install
pnpm run build     # Build TypeScript (0 errors)

pnpm run lint      # ESLint + oxlint (0 errors, 0 warnings)
```

Run all commands inside `nix develop .#default` to get the right toolchain (pnpm + bun + Node.js). Use `pnpm` for package management and scripts. Coverage runs via `bun test --coverage` (only Bun's native coverage captures dynamically-loaded `dist/*.js` files).

### Releasing

Releases are published in two steps through [`.github/workflows/release.yml`](.github/workflows/release.yml). Pushing an annotated `v*` tag runs the full `pnpm run verify` gate (build, lint, tests, coverage of at least 75% per file, zero code clones), packs the tarball and stages it on npm with [provenance](https://docs.npmjs.com/generating-provenance-statements) attestation. A maintainer then approves the staged version on npmjs.com, and `gh workflow run finalize-release.yml -f version=X.Y.Z` checks that the version is live and creates the GitHub Release.

```bash
# bump version in package.json and update CHANGELOG.md first
git tag -m "v1.0.0" v1.0.0
git push origin v1.0.0
```

The workflow can also be started by hand with `workflow_dispatch`: a dry run verifies the tree and the staged publish without writing to the registry. Staging uses [trusted publishing](https://docs.npmjs.com/trusted-publishers/#for-github-actions): the npm package settings authorize `LarsArtmann/typespec-asyncapi` with the workflow filename `release.yml`, and only the staging job gets the GitHub Actions OIDC permission. Approval on npmjs.com needs a one-time password, so it cannot run in a workflow, and `finalize-release.yml` is the only workflow with repository write permission.

## Status

| Metric      | Value                                                 |
| ----------- | ----------------------------------------------------- |
| Version     | 1.5.0 (npm, `latest`)                                 |
| Tests       | more than 1700 passing (vitest)                       |
| Coverage    | 96.2% average line coverage (gated at 75% per file)   |
| Build       | 0 TypeScript errors (strict mode)                     |
| Lint        | 0 errors, 0 warnings (ESLint + oxlint)                |
| Decorators  | 30                                                    |
| Diagnostics | 36 codes (20 error + 16 warning)                      |
| Protocols   | 22 (auto-generated from `@asyncapi/specs`)            |
| Duplication | 0% (jscpd, 0% threshold)                              |
| Output      | Validates against official AsyncAPI 3.1.0 JSON Schema |

## License

MIT
