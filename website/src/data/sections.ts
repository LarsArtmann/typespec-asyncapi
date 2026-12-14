import { stats } from "./stats";
import type { ComparisonRow, PipelineStep, UseCase } from "./types";

export const pipelineSteps: PipelineStep[] = [
  {
    step: "01",
    title: "Model in TypeSpec",
    desc: "Define event schemas, channels, operations, servers, and security in one typed language. Decorators carry AsyncAPI semantics; the compiler carries the validation.",
  },
  {
    step: "02",
    title: "Compile with tsp",
    desc: `tsp compile resolves imports, checks ${stats.diagnostics} diagnostics, and hands the type graph to the emitter — invalid protocols and misplaced bindings never reach the output.`,
  },
  {
    step: "03",
    title: "Emit the spec",
    desc: "A table-driven schema pipeline maps every scalar, constraint, union, and generic instantiation to JSON Schema, assembling the $ref chain AsyncAPI 3.1 expects.",
  },
  {
    step: "04",
    title: "Validate and ship",
    desc: `The ${stats.complianceTests}-test compliance suite proves every emitted document against the official AsyncAPI 3.1.0 JSON Schema — feed it to AsyncAPI Studio, generators, or CI.`,
  },
];

export const comparisonRows: ComparisonRow[] = [
  {
    feature: "AsyncAPI version",
    emitter: "3.1.0 (latest)",
    tspAsyncapi: "3.1.0",
    handwritten: "any",
  },
  {
    feature: "Output validation",
    emitter: "AJV, official 3.1.0 schema, in tests",
    tspAsyncapi: "official AsyncAPI parser, in tests",
    handwritten: "separate tooling",
  },
  {
    feature: "Protocols and bindings",
    emitter: `${stats.protocols} protocols, ${stats.bindings} generated bindings`,
    tspAsyncapi: "13 protocols, dedicated decorators",
    handwritten: "manual per protocol",
  },
  {
    feature: "Reusable components",
    emitter: "traits, parameters, correlation IDs, bindings",
    tspAsyncapi: "no traits; other components chosen by the emitter",
    handwritten: "copy-paste",
  },
  {
    feature: "Multi-file output",
    emitter: "split-schemas, $ref rewritten",
    tspAsyncapi: "one document; .proto and .avsc with previews",
    handwritten: "manual",
  },
  {
    feature: "Payload formats",
    emitter: "JSON Schema",
    tspAsyncapi: "JSON Schema; Protobuf and Avro as previews",
    handwritten: "any",
  },
  {
    feature: "Architecture",
    emitter: "@typespec/asset-emitter",
    tspAsyncapi: "direct AST traversal",
    handwritten: "not applicable",
  },
  {
    feature: "Compile-time diagnostics",
    emitter: `${stats.diagnostics} codes, no linter`,
    tspAsyncapi: "diagnostics and linter rules",
    handwritten: "lint only",
  },
  {
    feature: "Import existing AsyncAPI",
    emitter: "typespec-asyncapi-import CLI",
    tspAsyncapi: "none in 0.8.0",
    handwritten: "not applicable",
  },
  {
    feature: "Typed source of truth",
    emitter: "TypeSpec",
    tspAsyncapi: "TypeSpec",
    handwritten: "none",
  },
];

export const useCases: UseCase[] = [
  {
    title: "AsyncAPI as code",
    desc: "Schemas, examples, security schemes, and bindings regenerate from source — the spec can no longer drift from the system it describes.",
    icon: "cog",
    accent: "accent",
  },
  {
    title: "Multi-protocol estates",
    desc: `One TypeSpec namespace, Kafka + MQTT + WebSocket bindings with auto-injected versions and spec-checked placements across ${stats.protocols} protocols.`,
    icon: "refresh",
    accent: "accent",
  },
  {
    title: "CI compliance gates",
    desc: "Every build emits documents that pass the official AsyncAPI 3.1.0 JSON Schema — contract violations fail the pipeline, not production.",
    icon: "chart",
    accent: "accent",
  },
  {
    title: "Docs that stay current",
    desc: "Descriptions, tags, examples, and external docs live next to the operations they describe, so documentation updates itself on every compile.",
    icon: "bolt",
    accent: "accent",
  },
];
