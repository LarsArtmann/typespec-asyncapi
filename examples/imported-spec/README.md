# Imported Spec Example

Starts from a hand-written AsyncAPI 3.1 document instead of a TypeSpec file and walks the adoption path of the import command: import the document, compile the result, and compare what the emitter writes back.

- `asyncapi.yaml` is the existing document: one MQTT server with host variables, two channels (one with an address parameter), a `send` and a `receive` operation, three schemas, and one reusable message.
- `main.tsp` is the unmodified output of `typespec-asyncapi-import` on that document.

## Usage

After `pnpm install` and `pnpm run build` in the repository root, run from this directory. The import command never overwrites an existing `main.tsp`, so it writes to a scratch directory (`.scratch/` is ignored by git).

```bash
pnpm exec typespec-asyncapi-import asyncapi.yaml --output-dir ../../.scratch/imported-spec
pnpm exec tsp compile main.tsp
diff -u asyncapi.yaml tsp-output/@lars-artmann/typespec-asyncapi/asyncapi.yaml
```

The import prints one line, a warning about the namespace it derives from the title, because a TypeSpec namespace cannot contain a space:

```
warning normalized-value #/info/title: Namespace "Order Events" is emitted as "Order_Events".
```

Nothing else: the document uses only constructs the importer supports. Pass `--namespace OrderEvents` to choose the name yourself. `diff` exits with status 1 because the two documents differ.

Output: `tsp-output/@lars-artmann/typespec-asyncapi/asyncapi.yaml`

`diff ../../.scratch/imported-spec/main.tsp main.tsp` prints nothing: the committed file is exactly what the command writes.

## What `main.tsp` contains

- `@service` and `@apiVersion` from `info`, plus `@defaultContentType` and one `@server` per server
- One model per message, carrying `@message`; JSON Schema keywords without a TypeSpec decorator, such as `minimum` and `format`, stay as `@jsonSchemaExtension`
- `@publish` or `@subscribe`, `@channel`, and `@useChannelServer` on each operation

## What the diff shows

`asyncapi.yaml` is laid out the way the emitter writes its output, so the diff shows contract differences and no formatting noise. For a document of your own, expect more: key order and quoting differ, and a `$ref` that spells `{` and `}` unencoded comes back as `%7B` and `%7D`. Compare the parsed documents instead of the bytes.

What differs after the round trip, and why:

- **Channel parameters are added.** `orders/{orderId}/status` gains a `parameters` entry with an empty `orderId`. The emitter lists every `{placeholder}` of an address as a parameter with no fields.
- **A channel message becomes reusable.** `OrderStatusChanged` is declared on its channel in the original. The emitter stores every message under `components.messages` and leaves a `$ref` in the channel.
- **Each message gains a `title`.** It equals the `name`. The importer turns `name` into the `title` of `@message`, and the emitter writes that title to both fields.
- **Operations list their messages.** The original operations have no `messages`, which means all messages of the channel. The emitter always writes the list.

Everything else is equal: `info`, `defaultContentType`, the server with its variables, the three schemas, and the `name`, `summary`, `contentType`, and `payload` of both messages.

The importer skips what it cannot express. A `tags` list, a `bindings` object, a channel `parameters` block, or a root `id` is not imported: the command still writes `main.tsp` and prints one `warning` line per skipped field, with the pointer to it. Check those lines before you delete the original document.
