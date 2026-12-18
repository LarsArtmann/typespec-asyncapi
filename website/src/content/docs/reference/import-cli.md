---
title: Import CLI
description: typespec-asyncapi-import turns a local AsyncAPI 3.1 YAML or JSON document into a TypeSpec starting point. Options, output, warnings, and rejected input.
head:
  - tag: meta
    attrs:
      property: og:image
      content: "https://typespec-asyncapi.lars.software/og/reference/import-cli.png"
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
      content: "Import CLI — typespec-asyncapi"
  - tag: meta
    attrs:
      name: twitter:image
      content: "https://typespec-asyncapi.lars.software/og/reference/import-cli.png"
---

`typespec-asyncapi-import` generates a TypeSpec starting point from an existing AsyncAPI 3.1 document, so you can adopt TypeSpec without retyping the contract. It is a starting point, not a lossless conversion: anything it skips is reported as a warning with the exact location in the source document.

## Usage

```shell
typespec-asyncapi-import <path> --output-dir <directory> [--namespace <name>]
```

The command ships with the `@lars-artmann/typespec-asyncapi` package. Inside a project that installed it, run it through your package manager:

```shell
pnpm exec typespec-asyncapi-import asyncapi.yaml --output-dir imported
```

## Options

| Option         | Required | Effect                                                                                    |
| -------------- | -------- | ----------------------------------------------------------------------------------------- |
| `<path>`       | yes      | One local AsyncAPI 3.1 YAML or JSON file.                                                 |
| `--output-dir` | yes      | Directory for the generated file. It is created when missing.                             |
| `--namespace`  | no       | Name of the generated namespace. Defaults to an identifier derived from the `info.title`. |
| `--version`    | no       | Print the version of the installed package and exit successfully.                         |
| `--help`       | no       | Print the usage text and exit successfully.                                               |

A namespace name must start with an ASCII letter and use only ASCII letters, digits, and `_`. Other characters become `_`. A name that starts with anything else, is a reserved word, or would shadow a built-in type such as `string` gets a `Service_` prefix: `My API` becomes `My_API`, `2API` becomes `Service_2API`, and `string` becomes `Service_string`. Each rewritten name is reported with one `normalized-value` warning that names the original name and the name that is written, whether the name came from `--namespace` or from the `info.title`.

## Requirements

- **AsyncAPI 3.1 only.** A document with any other `asyncapi` version is rejected.
- **Local references only.** `$ref` must point inside the same document (`#/components/...`). External references are rejected rather than fetched.
- **A schema converter.** Schemas are converted through `@typespec/openapi3`: every entry under `components.schemas`, used or not, and every payload of a message that an imported operation sends or receives, inline or referenced. A message that no operation uses is skipped with a warning and needs no converter. Only a document with neither gets by without it. Install it next to the emitter:

  ```shell
  pnpm add -D @typespec/openapi3@^1.19.0
  ```

- **Types on named schemas.** Every entry under `components.schemas` must resolve to a schema that declares exactly one supported type (`string`, `boolean`, `integer`, `number`, `array`, or `object`) or no `type` but object keywords (`properties`, `required`, `additionalProperties`). An entry may be a `$ref` to another entry, and a scalar may also allow `"null"` (`type: [string, "null"]`). A schema with no `type` that has object keywords is imported as an object, whether it is named, nested, or the inline payload of a message. Each such schema produces one `normalized-value` warning: `Schema declares no type; imported as an object from its keywords.` A schema with neither a supported type nor object keywords still imports as `unknown` when it is nested, and is rejected when it is a named entry or an inline payload. A schema that declares an unsupported `type`, such as `unset`, is rejected even next to object keywords.

## Output

The command writes `<output-dir>/main.tsp` and nothing else:

- An existing `main.tsp` is never overwritten.
- The file is published only after the whole import succeeded. A rejected document leaves no file behind.
- The source is formatted with the TypeSpec formatter and starts with `import "@lars-artmann/typespec-asyncapi";`, ready for `tsp compile`.

## Example

Input:

```yaml
asyncapi: 3.1.0
info:
  title: Account Notifications
  version: 1.0.0
defaultContentType: application/vnd.account+json
servers:
  events:
    host: broker.example.test
    protocol: kafka
channels:
  registrations:
    address: accounts/registered
    servers:
      - $ref: "#/servers/events"
    messages:
      Registered:
        $ref: "#/components/messages/Registered"
operations:
  sendRegistration:
    action: send
    channel:
      $ref: "#/channels/registrations"
  receiveRegistration:
    action: receive
    channel:
      $ref: "#/channels/registrations"
    messages:
      - $ref: "#/channels/registrations/messages/Registered"
components:
  messages:
    Registered:
      title: Registration completed
      payload:
        $ref: "#/components/schemas/AccountRegistration"
  schemas:
    AccountRegistration:
      type: object
      required: [userId]
      additionalProperties: false
      properties:
        userId:
          type: string
          minLength: 3
        verified:
          type: boolean
          default: false
        previous:
          $ref: "#/components/schemas/AccountRegistration"
```

Output of `typespec-asyncapi-import asyncapi.yaml --output-dir imported`. The title `Account Notifications` is written as the namespace `Account_Notifications`, which is the one warning the command prints. The channel key `registrations` differs from its address, so `@channel` takes the address and the key:

```text
warning normalized-value #/info/title: Namespace "Account Notifications" is emitted as "Account_Notifications".
```

```typespec
import "@lars-artmann/typespec-asyncapi";
using TypeSpec.AsyncAPI;

@service(#{ title: "Account Notifications" })
@apiVersion("1.0.0")
@defaultContentType("application/vnd.account+json")
@server("events", #{ url: "broker.example.test", protocol: "kafka" })
namespace Account_Notifications;

@messageId("Registered")
@message(#{
  title: "Registration completed",
  contentType: "application/vnd.account+json",
})
@jsonSchemaExtension("additionalProperties", false)
model AccountRegistration {
  @jsonSchemaExtension("minLength", 3)
  userId: string;

  @jsonSchemaExtension("default", false)
  verified?: boolean;

  previous?: AccountRegistration;
}

@publish
@channel("accounts/registered", "registrations")
@useChannelServer("events")
op sendRegistration(): AccountRegistration;

@subscribe
@channel("accounts/registered", "registrations")
@useChannelServer("events")
op receiveRegistration(): AccountRegistration;
```

## What is imported

| AsyncAPI                                                                                                                  | TypeSpec                                                                                                                                                                             |
| ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `info.title`, `info.version`                                                                                              | `@service`, `@apiVersion`, and the namespace name                                                                                                                                    |
| `defaultContentType`                                                                                                      | `@defaultContentType` on the namespace                                                                                                                                               |
| `servers`: `host`, `protocol`, `protocolVersion`, `pathname`, `description`, `variables`                                  | `@server` on the namespace                                                                                                                                                           |
| `channels`: `address` and `servers`                                                                                       | `@channel` and `@useChannelServer` on each operation that uses the channel; `@channel` takes the channel key as a second argument when the key differs from the address              |
| `operations`: `action`, `channel`, `messages`, `description`, `summary`                                                   | `op` with `@publish` or `@subscribe`                                                                                                                                                 |
| Channel messages and reusable messages: `payload`, `title`, `name`, `summary`, `contentType`, `examples`, `correlationId` | One model per message, carrying `@message` and `@correlationId`; several messages over one schema become models that extend it; a payload that is not a model keeps only its payload |
| `components.schemas`                                                                                                      | Models, scalars, and unions, with JSON Schema keywords kept through `@jsonSchemaExtension`                                                                                           |

Reusable channels, operations, servers, server variables, and correlation IDs are supported: they are inlined where they are used, with a warning. Entries that nothing references are not imported and produce a warning. Channels that share an address stay separate channels when their keys differ.

Several messages can send or receive one schema. Each becomes a model of its own that extends the schema and adds no property, so the schema is declared once and every message keeps its own metadata:

```typespec
model User {
  id?: string;
}

@message(#{ contentType: "application/json" })
model UserCreated extends User {}

@message(#{ contentType: "application/avro" })
model UserDeleted extends User {}
```

When one of these messages has the key of the schema, or the name the schema is emitted as, that message is the model of the schema and the other messages extend it. A single message over a schema is the model of that schema itself, under the schema's name with `@messageId` when the two names differ.

## Warnings

Warnings report what was skipped or rewritten. They go to standard error, one per line, and do not change the exit status:

```text
warning <code> #<pointer>: <message>
```

The pointer is a JSON Pointer into the source document, for example `#/channels/registrations`. A warning that concerns the whole document or a command-line option carries no pointer.

| Code                | Meaning                                                                                  |
| ------------------- | ---------------------------------------------------------------------------------------- |
| `unsupported-field` | The field or construct exists but is not imported, or the input cannot be represented.   |
| `normalized-value`  | The value was accepted and rewritten because the emitter represents it in another shape. |

Typical warnings:

- A namespace name that was rewritten, for example `My API` as `My_API`.
- Root, `info`, server, channel, message, or schema fields that have no TypeSpec equivalent, such as `tags` or bindings.
- A channel with no operations, or a message that no imported operation uses.
- Every field but `payload` of a message whose payload is not a model, such as its `contentType`.
- A reusable definition under `components` that nothing references.
- A server protocol alias such as `websocket`, written as `ws`.
- A host variable that the host template uses but `variables` does not declare.

## Rejected input

Rejected input produces an error on standard error and exit status 1. No file is written.

```text
typespec-asyncapi-import #<pointer>: <message>
```

| Input                                                                                                                           | Message                                                                                                                              |
| ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| A document that is not AsyncAPI 3.1                                                                                             | `Only AsyncAPI 3.1 documents are supported.`                                                                                         |
| A reference to another file or URL                                                                                              | `External references are not supported.`                                                                                             |
| A reference that does not resolve                                                                                               | `Unresolved reference to <pointer>.`                                                                                                 |
| An operation whose channel is not under root `channels`                                                                         | `Operations must reference a root channel.`                                                                                          |
| An operation with no messages                                                                                                   | `Operations without messages are not supported.`                                                                                     |
| An operation message that is not declared on that channel                                                                       | `Operation message must reference a message entry on its channel.`                                                                   |
| A message payload that is neither a named schema nor an inline JSON object                                                      | `Messages must have a named or inline JSON object payload.`                                                                          |
| Several messages over one schema that is not an object, such as a scalar or an array                                            | `A payload shared by several messages must be an object schema.`                                                                     |
| A payload using the AsyncAPI 3.1 Multi Format Schema Object                                                                     | `Multi Format Schema Objects are not supported.`                                                                                     |
| A named schema with neither a supported, non-null `type` nor object keywords (`properties`, `required`, `additionalProperties`) | `A named schema requires a supported, explicit non-null type.`                                                                       |
| A server key, operation key, channel key or address, or message key named like `constructor` or `toString`                      | `This key cannot be emitted safely.`                                                                                                 |
| A property named `""` or `__proto__`                                                                                            | `This property name cannot be emitted safely.`                                                                                       |
| A tuple schema (`items` is an array)                                                                                            | `Tuple schemas are not supported.`                                                                                                   |
| The schema `false`                                                                                                              | `Boolean false schemas are not supported.`                                                                                           |
| A server protocol the emitter does not support                                                                                  | `Server protocol is not supported by the emitter.`                                                                                   |
| A correlation ID location that is not a `$message.header` or `$message.payload` expression                                      | `Expected a message runtime expression.`                                                                                             |
| A path that does not exist                                                                                                      | `Cannot read '<path>': no such file; pass the path of an existing AsyncAPI 3.1 YAML or JSON file.`                                   |
| A directory instead of a file                                                                                                   | `Cannot read '<path>': it is a directory; pass the path of a file.`                                                                  |
| A file the command is not allowed to read                                                                                       | `Cannot read '<path>': permission denied; make the file readable.`                                                                   |
| YAML or JSON that does not parse                                                                                                | `The input is not valid YAML or JSON: <code> at line <line>, column <column>.`                                                       |
| An alias whose anchor is not set earlier in the document                                                                        | `YAML aliases could not be expanded: the alias at line <line>, column <column> names no anchor that is set earlier in the document.` |
| Aliases that expand into too many values                                                                                        | `YAML aliases could not be expanded: the document expands its aliases into too many values.`                                         |

A missing `@typespec/openapi3` when schemas need it and an existing `main.tsp` are reported the same way. A read error with another cause keeps the message of the operating system. Errors that concern the whole file carry no pointer. A parse error names the code of the YAML parser, such as `BAD_INDENT` or `TAB_AS_INDENT`, and where the parser found it, never the text of the line.

## Exit status

| Status | Cause                                                                           |
| ------ | ------------------------------------------------------------------------------- |
| 0      | The file was written, or `--help` or `--version` was given                      |
| 1      | Invalid arguments, a file that cannot be read, rejected input, or a write error |

## Limits of the result

The generated file compiles with this emitter, but the emitter does not express everything AsyncAPI 3.1 allows:

- Bindings, tags, and protocol-specific fields are not imported.
- An operation key that is not a valid TypeSpec identifier gets a safe declaration name and `@operationId` with the original key; `@doc` and `@summary` stay on that operation.
- A channel's `description`, `title`, and `parameters` are not imported; only its `address`, `servers`, and messages are.
- Messages that share one payload schema do not reference it directly in the result: each references its own schema, which composes the shared schema through `allOf`. A tool that does not compose `allOf` sees an object without properties for such a message, as for any other model that extends another.
- A message whose payload is not a model, such as a string or a nullable schema, keeps its payload and nothing else: `@message` and `@messageId` apply to models only. Its other fields are reported with a warning, and the emitter names the message after the payload schema when the key differs. An array payload is a model and keeps its fields.
- Compare the emitted document with the original before replacing it. The [Migration guide](/getting-started/migration/) walks through the steps.
