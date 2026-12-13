---
title: Decorators
description: All 32 decorators — channels, messages, servers, security, bindings, and reusable components.
head:
  - tag: meta
    attrs:
      property: og:image
      content: "https://typespec-asyncapi.lars.software/og/guides/decorators.png"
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
      content: "Decorators — typespec-asyncapi"
  - tag: meta
    attrs:
      name: twitter:image
      content: "https://typespec-asyncapi.lars.software/og/guides/decorators.png"
---

Every AsyncAPI-specific decorator is declared in `lib/main.tsp` and accepts both `{}` (model expression) and `#{}` (value literal) syntax. Decorators that misconfigure emit compile-time diagnostics — see [Diagnostics](/reference/diagnostics/).

:::note
Reserved words cannot be keys in `#{}` literals (`model`, `enum`, `default`, ...). Use camelCase keys, and remember `#{}` members need commas.
:::

## Core messaging

| Decorator                      | Target    | Purpose                                                                                                                                                                                                                                                   |
| ------------------------------ | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@channel(address, id?)`       | Operation | Defines a channel address and optional channel ID                                                                                                                                                                                                         |
| `@publish` / `@subscribe`      | Operation | Marks operation as send / receive                                                                                                                                                                                                                         |
| `@reply(replyModel, address?)` | Operation | Reply of a request-reply operation: its model first, then the return type's messages when a parameter is the operation's message; its address is a runtime expression (`reply.address`) or the address of the channel the reply goes to (`reply.channel`) |

An operation also documents its channel: the `@doc`, `@summary` and `@tags` of a `@channel` operation become the channel's `description`, `summary` and `tags`, and when several operations share a channel the last one that carries them wins. This copy is deliberate: no decorator targets a channel on its own, so a channel is documented through one of its operations.

## Servers

| Decorator                       | Target    | Purpose                                                                    |
| ------------------------------- | --------- | -------------------------------------------------------------------------- |
| `@server(name, config)`         | Namespace | Defines server (url, protocol, description, variables)                     |
| `@useChannelServer(name)`       | Operation | Binds a channel to a specific server                                       |
| `@reusableServer(name, config)` | Namespace | Declares `components.servers` entry; `@useChannelServer` resolves it first |

## Messages

| Decorator                  | Target                | Purpose                                                      |
| -------------------------- | --------------------- | ------------------------------------------------------------ |
| `@message(config)`         | Model                 | Message metadata (title, contentType, description, examples) |
| `@messageId(id)`           | Model                 | Overrides auto-generated message key                         |
| `@header(name, value?)`    | Model / ModelProperty | Defines message headers                                      |
| `@correlationId(location)` | Model                 | Correlation ID runtime expression for message tracing        |

## Protocols and bindings

| Decorator                        | Target                        | Purpose                                                       |
| -------------------------------- | ----------------------------- | ------------------------------------------------------------- |
| `@protocol(config)`              | Operation / Model             | Protocol-specific config at spec-correct placements           |
| `@bindings(config)`              | Operation / Model / Namespace | Generic protocol bindings (auto-versioned, placement-checked) |
| `@reusableBinding(name, config)` | Namespace                     | Declares a reusable binding                                   |
| `@useBinding(name)`              | Operation / Model / Namespace | References a reusable binding                                 |
| `@useChannelBinding(name)`       | Operation                     | References a reusable channel binding                         |

See [Protocol Bindings](/guides/bindings/) for per-protocol placement rules.

## Security

| Decorator                    | Target                | Purpose                                                          |
| ---------------------------- | --------------------- | ---------------------------------------------------------------- |
| `@security(config)`          | Operation / Namespace | Declares security schemes (oauth2, httpApiKey, scramSha512, ...) |
| `@operationSecurity(config)` | Operation             | Attaches security requirements to one operation                  |

See [Security](/guides/security/) for scheme details.

## Document metadata

| Decorator                          | Target                                        | Purpose                                                               |
| ---------------------------------- | --------------------------------------------- | --------------------------------------------------------------------- |
| `@externalDocs(url, description?)` | Operation, Model, Namespace                   | Adds an External Documentation Object (Namespace → info.externalDocs) |
| `@apiVersion(version)`             | Namespace                                     | Sets `info.version`                                                   |
| `@defaultContentType(type)`        | Namespace                                     | Sets `defaultContentType` on document root                            |
| `@operationId(id)`                 | Operation                                     | Overrides auto-generated operation key                                |
| `@jsonSchemaExtension(key, value)` | Model / ModelProperty / Union / Enum / Scalar | Arbitrary JSON Schema keywords, repeatable                            |
| `@extension(key, value)`           | Namespace / Operation / Model                 | AsyncAPI `x-` spec extensions (root / operation / message objects)    |
| `@tags(value)`                     | Model / Operation / Namespace                 | Tags (strings or rich objects)                                        |

## Reusable components

| Decorator                                | Target    | Purpose                                                         |
| ---------------------------------------- | --------- | --------------------------------------------------------------- |
| `@operationTrait(name, config)`          | Namespace | Declares `components.operationTraits` entry                     |
| `@useOperationTrait(name)`               | Operation | References an operation trait                                   |
| `@messageTrait(name, config)`            | Namespace | Declares `components.messageTraits` entry                       |
| `@useMessageTrait(name)`                 | Model     | References a message trait                                      |
| `@parameter(name, config)`               | Namespace | Declares `components.parameters` for channel address templating |
| `@reusableCorrelationId(name, location)` | Namespace | Declares `components.correlationIds` entry                      |
| `@useCorrelationId(name)`                | Model     | References a reusable correlation ID                            |

See [Reusable Components](/guides/reusable-components/) for worked examples.

## Standard TypeSpec decorators

These come from `@typespec/compiler` and are fully supported: `@pattern`, `@minValue`, `@maxValue`, `@minLength`, `@maxLength`, `@format`, `@minItems`, `@maxItems`, `@doc`, `@summary` (maps to `title`), `@example` (maps to `examples`), `@visibility` (maps to `readOnly`/`writeOnly`), `@encodedName`, `@encode`, `#deprecated`, and default values via `prop: Type = value`.

## Where to go next

- [Schema Generation](/guides/schemas/) — how models and constraints become JSON Schema
- [Security](/guides/security/) — the 13 valid scheme types
- [Emitter Options](/reference/emitter-options/) — output format and file layout
