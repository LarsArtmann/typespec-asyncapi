---
title: Schema Generation
description: How TypeSpec models, scalars, constraints, unions, and generics become JSON Schema components.
head:
  - tag: meta
    attrs:
      property: og:image
      content: "https://typespec-asyncapi.lars.software/og/guides/schemas.png"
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
      content: "Schema Generation — typespec-asyncapi"
  - tag: meta
    attrs:
      name: twitter:image
      content: "https://typespec-asyncapi.lars.software/og/guides/schemas.png"
---

Every TypeSpec scalar maps to the correct JSON Schema type and format. Named models, enums, and scalars are emitted as reusable `components.schemas` entries referenced by `$ref`.

## Scalar mapping

int8-64, uint8-64, float32/64, `dateTime` (`format: date-time`), `duration`, `bytes`, `url`, and more — roughly 30 intrinsic mappings.

Notable cases:

- `unknown`, `void`, `never` emit `{}` — the unconstrained schema, not `type: "string"`
- `null` emits `{ type: "null" }`, so `string | null` composes `anyOf: [{type: "string"}, {type: "null"}]`; a nullable anonymous model, indexed generic or model that extends an array carries its full schema beside `null` (`lit: { a: string } | null`, `Lookup<{ a: string }> | null`), and a model that extends an array is that array (`model Ext<T> extends Array<T> {}`)
- `decimal` emits `type: string` + `format: decimal` (JSON floats lose precision; the string form is the JSON Schema convention)
- A custom scalar takes the JSON type of the scalar it extends; `@encode` on it overrides that type, so `@encode(string) scalar Id extends int64` emits `{ type: "string" }`
- The default and the examples of a property are written as the wire carries them: with `@encode(string)`, a default of `7` is written as `"7"` and a default of `true` as `"true"`, because the property's schema says `type: "string"`
- `@encode` on a nullable property applies to the non-null variant, so `@encode(string) count: int32 | null` emits `anyOf: [{type: "string"}, {type: "null"}]`; on a union of two scalars it changes nothing

## Constraint decorators

All standard constraints map to validation keywords:

| TypeSpec                                    | JSON Schema                             |
| ------------------------------------------- | --------------------------------------- |
| `@minValue` / `@maxValue`                   | `minimum` / `maximum`                   |
| `@minValueExclusive` / `@maxValueExclusive` | `exclusiveMinimum` / `exclusiveMaximum` |
| `@minLength` / `@maxLength`                 | `minLength` / `maxLength`               |
| `@pattern`                                  | `pattern`                               |
| `@minItems` / `@maxItems`                   | `minItems` / `maxItems`                 |
| `#deprecated`                               | `deprecated: true`                      |
| `@summary`                                  | `title`                                 |
| `@example`                                  | `examples`                              |
| `@visibility`                               | `readOnly` / `writeOnly`                |
| `prop: Type = value`                        | `default`                               |

Validation keywords are skipped on `$ref` schemas (Draft-07 ignores siblings); metadata keywords (`description`, `title`, `examples`, `deprecated`, `default`) are valid `$ref` siblings and are applied.

### Visibility

JSON Schema has two visibility markers, so a property schema gets at most one of them:

- `readOnly: true` when only `Lifecycle.Read` is visible
- `writeOnly: true` when `Lifecycle.Create` or `Lifecycle.Update` is visible and `Lifecycle.Read` is not
- no marker in every other case

| You write                                                          | The property schema gets                       |
| ------------------------------------------------------------------ | ---------------------------------------------- |
| no decorator                                                       | no marker                                      |
| `@visibility(Lifecycle.Read)`                                      | `readOnly: true`                               |
| `@visibility(Lifecycle.Create)` or `@visibility(Lifecycle.Update)` | `writeOnly: true`                              |
| `@visibility(Lifecycle.Read, Lifecycle.Create)`                    | no marker                                      |
| `@visibility(Lifecycle.Delete)` or `@visibility(Lifecycle.Query)`  | no marker and an `unmapped-visibility` warning |
| `@removeVisibility(Lifecycle.Read)`                                | `writeOnly: true`                              |
| `@removeVisibility(Lifecycle.Delete)`                              | no change and an `unmapped-visibility` warning |
| `@invisible(Lifecycle)`                                            | no change and an `unmapped-visibility` warning |

`Lifecycle.Delete` and `Lifecycle.Query` have no JSON Schema keyword. Naming them in `@visibility` or `@removeVisibility` never changes the emitted schema, so the emitter reports each one as `unmapped-visibility`. Values of a custom visibility class, such as `@visibility(Tree.Leaf)`, are reported the same way. `@invisible(Lifecycle)` hides a property from every context, which one schema cannot express: the property stays in the schema without a marker.

Only the decorators you write are checked. Visibility that another library sets for its own purpose, for example `@query` from `@typespec/http`, changes nothing and is not reported. Silence an expected case with `#suppress "@lars-artmann/typespec-asyncapi/unmapped-visibility"`.

## Inheritance and polymorphism

```typespec
model BaseEvent { id: string; }
model OrderEvent extends BaseEvent { amount: decimal; }
```

`OrderEvent` emits `allOf: [{ $ref: "#/components/schemas/BaseEvent" }]` with only its own properties. `@discriminator` adds the `discriminator` keyword and auto-adds the property to `required`.

### Messages that share a payload model

A message is a model. Two messages with the same payload and different metadata are therefore two models that extend the payload model and add no property:

```typespec
model User { id: string; name: string; }

@message(#{ contentType: "application/json" })
model UserCreated extends User {}

@message(#{ contentType: "application/avro" })
model UserDeleted extends User {}
```

`components.messages` gains `UserCreated` and `UserDeleted`, each with its own content type and a payload that references its own schema. Both schemas are `allOf: [{ $ref: "#/components/schemas/User" }]`, so `User` is declared once. A tool that does not compose `allOf` reads such a payload as an object without properties.

## Unions

- A union emits `anyOf`: a value belongs to a TypeSpec union when it matches at least one variant, and two models whose shapes overlap can both match one value
- A tagged union emits `oneOf`: every variant requires a property with its own literal values (such as `status: "success"` and `status: "error"`), so no value matches two variants there
- String-literal unions emit `enum`
- A union with an `unknown` variant is `{}`, which accepts every value; equal variants are written once (`null | null`)
- An enum member used as a type is its value: `Status.active | null` emits `anyOf: [{ const: "active" }, { type: "null" }]`
- As the payload of an operation, a union whose variants all have a name gives one message per variant (`Item | null`); any other union, such as `{ x: string } | null` or `"a" | null`, gives one message whose payload is the schema of the union
- Named unions are declared in `components.schemas` and receive `@doc`/`@summary` as `description`/`title`

## Generic models

Generic instantiations get stable, argument-derived schema names:

- `Page<User>` emits `components.schemas.PageUser`
- `Box<int32>` emits `BoxInt32`, `Page<Page<User>>` emits `PagePageUser`
- Anonymous or literal arguments (`Box<{ x: string }>`) inline instead of referencing
- An inlined instantiation keeps its base: `A<{ x: string }>` where `A<T> extends B<T>` emits its own properties with the base's schema in `allOf`, and `model Sub extends Lookup<{ a: string }> {}` keeps the base's record (`additionalProperties`) in `allOf`
- `Record<T>` maps to `{ type: "object", additionalProperties }`
- A model with an indexer is named like any other model: `model Node { ...Record<Node> }` is declared as `Node` and referenced by `$ref`, also from its own indexer and from an indexed base model
- Instantiations of your own indexed generics are named the same way (`StringMap<int32>` emits `StringMapInt32`); only the standard `Record<T>` stays inline
- A model named `PageUser` colliding with `Page<User>` triggers a `duplicate-schema-name` warning

## Arrays and records

- `Item[]` emits `items: { $ref: "#/components/schemas/Item" }`
- `Record<Item>` emits `additionalProperties: { $ref }`
- `Record<string>` maps to `{ type: "object", additionalProperties: { type: "string" } }`
- A model declared with `is` over an array is declared under its name: `model Reading is string[]` emits `components.schemas.Reading: { type: "array", items: { type: "string" } }`

## Custom JSON Schema keywords

`@jsonSchemaExtension(key, value)` attaches arbitrary keywords (`multipleOf`, vendor extensions) to any Model, ModelProperty, Union, Enum, or Scalar — inline and as `$ref` siblings. Repeatable; the outermost same-key application wins.

## Where to go next

- [Decorators](/guides/decorators/) — full decorator reference
- [Multi-File Output](/guides/split-schemas/) — one file per schema
- [polymorphism example](https://github.com/LarsArtmann/typespec-asyncapi/tree/master/examples) — discriminator and union patterns
