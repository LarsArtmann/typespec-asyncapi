# Unknown Payload Example

A channel whose payload the producer does not announce, declared with `unknown`.

## Usage

```bash
# From the project root
tsp compile examples/unknown-payload
```

Output: `tsp-output/@lars-artmann/typespec-asyncapi/asyncapi.yaml`. The same document is in `expected-output.yaml`.

## What it demonstrates

- `op receiveHeartbeat(): unknown` emits one message whose payload is `{}`.
- A property typed `unknown` (`Envelope.payload`) is emitted as `payload: {}`.
- `{}` is the JSON Schema that accepts every value: any JSON type, including `null`, numbers, strings, arrays and objects. Nothing is made up for a type the emitter cannot describe: there is no `type: "string"`.

## When to use it

Use `unknown` when the producer cannot promise a shape, such as a passthrough message or a device heartbeat with an opaque body. A consumer must treat such a payload as opaque data and validate it itself. Prefer a model, a scalar or a union of named models whenever you can describe the shape. A union with an `unknown` variant is unconstrained as well, because every value matches it.

Before 1.5.0, `unknown | null` was emitted as `anyOf: [{ type: "string" }, { type: "null" }]`, which rejected numbers (#352).
