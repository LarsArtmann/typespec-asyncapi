## Symptom

On master `98d13a73`, this document, a message with a content type over a string schema:

```yaml
asyncapi: 3.1.0
info:
  title: Scalar Service
  version: 1.0.0
channels:
  events:
    address: events
    messages:
      Reading:
        payload:
          $ref: "#/components/schemas/Reading"
        contentType: application/json
operations:
  publishReading:
    action: send
    channel:
      $ref: "#/channels/events"
components:
  schemas:
    Reading:
      type: string
```

imports with one warning (the namespace) as:

```typespec
@message(#{ contentType: "application/json" })
scalar Reading extends string;
```

`tsp compile` rejects that line:

```text
Cannot apply @message decorator to Reading since it is not assignable to Model
```

An array schema gives the same result. Several messages over such a schema are rejected since #318; a single one is not.

## Root cause (source)

`@message` targets models (`lib/main.tsp`). The importer writes the metadata of a message on the schema declaration, whatever its type (`src/importer/messages.ts`, `src/importer/schema-adapter.ts`).

## Fix

- [ ] A message with metadata over a schema that is not an object no longer produces a document that fails to compile: either it imports with a warning for each field that cannot be carried, or it is rejected with a message that says why.
- [ ] A test for a scalar and an array payload, and a round trip that compiles.
- [ ] The reference page states the rule.

## To verify

The output for the document above compiles with `tsp compile`, or the import stops with the new message.

---

💘 Generated with Crush
