---
title: Related Tools
description: The ecosystem around typespec-asyncapi — TypeSpec, AsyncAPI tooling, and sibling emitters.
head:
  - tag: meta
    attrs:
      property: og:image
      content: "https://typespec-asyncapi.lars.software/og/related-tools.png"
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
      content: "Related Tools — typespec-asyncapi"
  - tag: meta
    attrs:
      name: twitter:image
      content: "https://typespec-asyncapi.lars.software/og/related-tools.png"
---

## The TypeSpec ecosystem

- [TypeSpec](https://typespec.io/) — the language this emitter consumes. Install the compiler with `npm install -g @typespec/compiler`.
- [TypeSpec playground](https://typespec.io/playground) — experiment with the language in the browser
- [`@typespec/openapi3`](https://www.npmjs.com/package/@typespec/openapi3) — model REST APIs in the same TypeSpec sources; many teams run both emitters over one spec
- [`@typespec/versioning`](https://github.com/microsoft/typespec/tree/main/packages/versioning) — versioned API libraries (integrated: latest enum value feeds `info.version`)

## The AsyncAPI ecosystem

- [AsyncAPI Initiative](https://www.asyncapi.com/) — the specification this emitter targets
- [AsyncAPI Studio](https://studio.asyncapi.com/) — visualize and edit the emitted documents
- [AsyncAPI parser](https://github.com/asyncapi/parser-api) — programmatic validation of emitted specs
- [Spectral](https://github.com/stoplightio/spectral) — lint rules on top of schema validation. The `spectral:asyncapi` ruleset covers AsyncAPI 2.0–2.6 and 3.0/3.1 (3.1 rules shipped in `@stoplight/spectral-rulesets` 1.23.0, Oct 2026; older versions apply no AsyncAPI rules to 3.x documents)
- [`@asyncapi/specs`](https://github.com/asyncapi/spec-bindings) — the binding schemas this emitter's validation is generated from

## Alternative emitters

| Tool                                                       | Approach                                                       | AsyncAPI version |
| ---------------------------------------------------------- | -------------------------------------------------------------- | ---------------- |
| typespec-asyncapi (this)                                   | TypeSpec emitter, output AJV-validated in the compliance suite | 3.1.0            |
| [tsp-asyncapi](https://www.npmjs.com/package/tsp-asyncapi) | TypeSpec emitter, direct AST traversal                         | 3.1.0            |
| Hand-written YAML                                          | none                                                           | any              |

The [comparison table on the landing page](/) covers capability differences in detail. The short version, checked 2026-12-13 against `tsp-asyncapi` 0.8.0 (npm, published 2026-10-12) at commit `44e2aee1f1` of its repository:

| Capability                     | typespec-asyncapi                                                                                  | tsp-asyncapi 0.8.0                                                                                           |
| ------------------------------ | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| AsyncAPI version               | 3.1.0                                                                                              | 3.1.0                                                                                                        |
| Output validation              | AJV against the official 3.1.0 schema, in the compliance suite                                     | the official AsyncAPI parser, in its test suite                                                              |
| Protocols and bindings         | 22 protocols, 19 bindings with rules generated from `@asyncapi/specs`                              | 13 protocols with dedicated decorators and a generic `@binding`; field rules kept in TypeScript source files |
| Reusable components            | traits, parameters, correlation IDs and bindings declared with decorators (7 `components.*` slots) | no traits; the emitter writes parameter, correlation ID and binding components itself                        |
| Multi-file output              | `split-schemas` with `$ref` rewriting                                                              | one document; `.proto` or `.avsc` payload files with the Protobuf and Avro previews                          |
| `@typespec/versioning`         | `info.version` from the versioned enum                                                             | not supported (its README lists it as TBD)                                                                   |
| Payload formats                | JSON Schema                                                                                        | JSON Schema, plus Protobuf and Avro previews                                                                 |
| Compile-time checks            | diagnostics                                                                                        | diagnostics and a linter rule set                                                                            |
| Importing an existing document | `typespec-asyncapi-import` CLI                                                                     | no importer in 0.8.0                                                                                         |
| Documentation site             | this site, English                                                                                 | VitePress site, English and Traditional Chinese                                                              |

The two emitters differ in what they offer rather than in the AsyncAPI version: `tsp-asyncapi` has Protobuf and Avro payloads, a linter rule set, extensions on channel objects and a bilingual documentation site; this emitter has traits, `split-schemas`, `info.version` from `@typespec/versioning` and the Import CLI. The [evidence record](https://github.com/LarsArtmann/typespec-asyncapi/blob/master/docs/analysis/2026-12-13_tsp-asyncapi-comparison-evidence.md) lists the source of each cell and the six specs compiled with both emitters, whose documents all passed the official AsyncAPI 3.1.0 JSON Schema and the official AsyncAPI parser.

## Where to go next

- [Installation](/getting-started/installation/) — get started
- [FAQ](/faq/) — versions, validation, and mixed-emitter questions
- [Architecture](/reference/architecture/) — how the emitter is put together
- [Changelog](/changelog/) — current status
