# Evidence record: this emitter next to `tsp-asyncapi` 0.8.0

**Created:** 2026-12-13 · worker via Crush · backlog: verified comparison, #326

**Repeated:** at `663573eb`, machine clock 2026-12-14T04:59Z, with the same results.

Point-in-time record for every comparison with `tsp-asyncapi` on the README, the landing page, the FAQ and the related-tools page. Nothing here is a rating. Each row states what each emitter does and where that was read or run.

Column two names paths in this repository at `663573eb`. Column three names paths relative to the root of the `tsp-asyncapi` repository at the commit in section 1.

## 1. Pins

| What | Value | Checked with |
| --- | --- | --- |
| npm package | `tsp-asyncapi` 0.8.0, also `dist-tags.latest` | `pnpm view tsp-asyncapi version dist-tags --json` |
| npm publish time | 2026-10-12T07:17:16Z | `pnpm view tsp-asyncapi time --json` |
| Installed with it | `tsp-asyncapi-core` 0.5.0, `yaml` 2.9.1 | `node_modules/.pnpm` of the scratch project |
| GitHub default branch | `main` at `44e2aee1f1abbaee74bc7fa4d321e96b3d2c06b7`, committer date 2026-10-12T07:23:32Z | `gh api repos/marvin-hsu/tsp-asyncapi/commits/main` |
| Pushes after that | `pushed_at` 2026-11-28T08:28:03Z on two dependabot branches (`dependabot/npm_and_yarn/dev-minor-and-patch-e157755e46`, `dependabot/github_actions/SonarSource/sonarqube-scanner-8.5.1`); `main` unchanged | `gh api repos/marvin-hsu/tsp-asyncapi/branches` |
| Snapshot read | Tarball of the pinned commit, 643 files, same count as the blobs of its tree | `gh api repos/marvin-hsu/tsp-asyncapi/tarball/<sha>` |
| Snapshot against the installed package | `lib/main.tsp` and `README.md` of the installed `tsp-asyncapi`, and `lib/main.tsp` of the installed `tsp-asyncapi-core`, are byte-identical to the snapshot. `dist/` was not compared | `diff` |

Checked on 2026-12-13 and again at machine clock 2026-12-14T04:59Z. Both times npm and `main` gave the values above.

## 2. How the facts were established

1. Read at the pin: `README.md`, `packages/tsp-asyncapi/lib/main.tsp`, `packages/tsp-asyncapi-core/lib/main.tsp`, `packages/tsp-avro/lib/main.tsp`, the four `package.json` files, `docs/` (VitePress sources), `examples/` and `test/`.
2. Every "not found" below names what was searched.
3. Static counts come from `rg` over the snapshot. No test suite of `tsp-asyncapi` was run.
4. Six specs were compiled with both emitters (section 4). The `tsp-asyncapi` inputs use only decorators its own documentation declares.
5. Every emitted document was validated twice:
   - AJV 8.20.0 against `node_modules/@asyncapi/specs/schemas/3.1.0-without-$id.json` from this repository, with the same settings as `test/utils/schema-validator.ts` (`new Ajv({ allErrors: true, strict: false })`, YAML parsed with `yaml`).
   - The official `@asyncapi/parser` 3.6.6 from this repository, error severity only, the validator the `tsp-asyncapi` test suite uses (`test/utils/spec-validation.ts`). This one also resolves `$ref` values. A document with a dangling `$ref` passes AJV and fails the parser, so both checks were run.

### Versions in the run

| Tool | Version |
| --- | --- |
| Node.js | v24.22.3 |
| pnpm | 12.9.0 |
| `@typespec/compiler` | 1.18.1, used for both emitters |
| `tsp-asyncapi` | 0.8.0 from npm, with `tsp-asyncapi-core` 0.5.0 |
| `@lars-artmann/typespec-asyncapi` | 1.4.1 at `663573eb`, linked from this worktree, `dist/` built from that commit |
| `@typespec/versioning` | 0.88.0 |
| `ajv`, `yaml`, `@asyncapi/specs`, `@asyncapi/parser` | 8.20.0, 2.9.1, 6.11.1, 3.6.6 |

The scratch project lives outside the workspace, with its own `pnpm-workspace.yaml`. The lockfile and `package.json` of this repository have the same SHA-256 before and after the installs. The first run was on 2026-12-13 at `b4dc570d`; the run recorded here was repeated at `663573eb` and gave the same results.

## 3. Capabilities

| Capability | This emitter | `tsp-asyncapi` 0.8.0 | Note |
| --- | --- | --- | --- |
| AsyncAPI version | `asyncapi: 3.1.0` (`src/document-builder.ts:52`); all documents in section 4 | `asyncapi: 3.1.0` (`packages/tsp-asyncapi-core/src/constants.ts:64`); all documents in section 4 | Same version. The README sample output of `tsp-asyncapi` shows `asyncapi: 3.1.0` at every release tag read: `v0.1.4`, `v0.2.1`, `v0.3.0`, `tsp-asyncapi@0.4.0` to `0.8.0` |
| Protocols | 22 protocol names accepted on servers (`src/constants/protocols.ts`); binding rules for 19 of them generated from `@asyncapi/specs` 6.11.1 by `scripts/generate-binding-specs.ts` into `src/constants/generated-bindings.ts` | 13 protocols with dedicated decorators: Kafka, WebSocket, MQTT, HTTP, AMQP, NATS, Pulsar, Google Cloud Pub/Sub, Amazon SQS, AnypointMQ, JMS, IBM MQ, Solace (`docs/reference/bindings/index.md:10`); 30 such decorators plus the generic `@binding(protocol, config)` in `packages/tsp-asyncapi-core/lib/main.tsp:428-726` | How the rules are made differs. `tsp-asyncapi` keeps its field rules in 33 TypeScript files under `packages/tsp-asyncapi-core/src/decorators/bindings/`; none of its four `package.json` files declares a dependency on `@asyncapi/specs`; its build script is `tsc -b tsconfig.ws.json`. `amqp1`, `redis` and `stomp` are reached there with `@binding` (`docs/reference/bindings/index.md`) |
| Reusable components | Declared with decorators: `@operationTrait`, `@messageTrait`, `@parameter`, `@reusableCorrelationId`, `@reusableBinding`, `@reusableServer` and their reference decorators, 12 declarations in `lib/main.tsp:188-261`; the guide lists 7 `components.*` slots (`website/src/content/docs/guides/reusable-components.md`) | No traits: `README.md:345` lists `traits` as not supported, and `packages/tsp-asyncapi/src/types/document.ts:335-338` says `operationTraits` and `messageTraits` are not implemented. The emitter writes up to 12 other `components.*` sections on its own decision: `schemas`, `serverVariables`, `messages`, `securitySchemes`, `parameters`, `correlationIds`, `serverBindings`, `channelBindings`, `operationBindings`, `messageBindings`, `tags`, `externalDocs` (`docs/reference/reusable-components.md`). No decorator declares a named trait, parameter or correlation ID component (56 declarations in `packages/tsp-asyncapi-core/lib/main.tsp`) | Probe D. Both sides put `parameters` and `correlationIds` under `components`. Only this emitter has traits |
| Multi-file output | `split-schemas: true` writes every `components.schemas` entry to `schemas/Name.yaml` and rewrites the `$ref` values (`website/src/content/docs/guides/split-schemas.md`, `src/schema-splitter.ts`) | One AsyncAPI document per compile. The five emitter options are `file-type`, `output-file`, `asyncapi-id`, `default-content-type`, `preview-features` (`docs/reference/emitter-options.md`); `README.md:347` lists "Multi-file output, cross-file `$ref`" as not supported | With a preview feature on, `tsp-asyncapi` also writes `.proto` files (`examples/16-protobuf-payloads/proto/`) or `.avsc` files (`examples/18-avro-payloads/schemas/`) next to the document |
| `@typespec/versioning` | `info.version` is the `version` option, else `@apiVersion`, else the latest value of the `@versioned` enum (`src/document-builder.ts`, `website/src/content/docs/guides/versioning.md`); probe E emitted `info.version: 2.0.0` | `README.md:344` lists it as "TBD" and refers to microsoft/typespec#10551. No other mention in `packages/` or `docs/` | Probe E compiled without diagnostics; `info.version` stayed `1.0.0` from `@info` and the `@added(Versions.v2)` property is in the payload |
| Generic models | `Page<User>` is emitted as `components.schemas.PageUser` (`website/src/content/docs/guides/schemas.md:116-124`) | `Page<string>` becomes `PageString` in `components.schemas` (`README.md:261`, `docs/guide/schema-conversion/templated-models.md`) | Same naming rule. Not run |
| `x-` specification extensions | `@extension(key, value)` on a Namespace (document root), an Operation or a Model (`lib/main.tsp:170-186`) | `@extension(key, value)` on any target; it reaches `info`, a channel, an operation or a message (`packages/tsp-asyncapi-core/lib/main.tsp:136-154`, `README.md:273`, `examples/15-specification-extensions/main.tsp`) | Probe F. `tsp-asyncapi` wrote an extension on the channel object; this emitter has no decorator target for a channel object |
| Output validation | `test/utils/schema-validator.ts` validates compiled output with AJV against the official 3.1.0 JSON Schema; 403 compliance tests (`website/src/data/stats.ts`, counted from `test/compliance/` by `website/scripts/sync-stats.mjs`) | Tests validate emitted documents with the official `@asyncapi/parser` (`test/utils/spec-validation.ts`, `validateAsyncAPI`); the matcher `toBeValidAsyncAPI` (`test/setup.ts`) is called 53 times in 12 test files; `test/integration/spec-validation.test.ts` covers each protocol and binding shape; `@asyncapi/parser` `^3.6.3` is a devDependency of the repository root | In `tsp-asyncapi` 0.8.0 the property-based suite has 43 `fc.assert` calls in 19 test files under `test/property-based/`, and 179 `*.test.ts` files are under `test/`. A test count says nothing about either output, so the public table no longer compares counts |
| Importing an existing document | `typespec-asyncapi-import` writes a TypeSpec starting point from a local AsyncAPI 3.1 YAML or JSON file (`bin` in `package.json`, `src/importer/cli.ts`, `website/src/content/docs/reference/import-cli.md`) | No importer found: none of the four `package.json` files has a `bin` field, and nothing in `README.md`, the three package READMEs or `docs/` describes reading an AsyncAPI document | The search covered "to TypeSpec", "reverse", "existing AsyncAPI", "import" and "generate TypeSpec" |
| Diagnostics and linter | 44 diagnostic codes (`website/src/data/stats.ts`, counted from `src/lib.ts`). No linter rule set: `linter` appears in neither `lib/main.tsp` nor `package.json` | 120 diagnostic codes documented (`docs/reference/diagnostics.md`); a TypeSpec linter rule set `tsp-asyncapi/recommended` with 6 of its 7 rules on (`docs/reference/linter.md`, `README.md` "Linter") | `tsp-asyncapi` has a linter; this emitter has none |
| Request and reply | `@reply(replyModel, address?)` (`lib/main.tsp:131`) | A `reply` object when both sides of a `@send` signature name messages, plus `@replyChannel` and `@replyAddress` (`docs/guide/request-reply.md`, `packages/tsp-asyncapi-core/lib/main.tsp:391,408`) | Probe B. Both wrote `reply.messages`; `tsp-asyncapi` also wrote `reply.channel` |
| Payload formats | JSON Schema. A non-JSON `contentType` or `schemaFormat` in `@message` points the payload at an external schema (`lib/main.tsp:20-25`). `src/` and `lib/` contain no Protobuf or Avro emitter | Preview features, off by default: `protobuf` writes proto3 text through the optional peer `@typespec/protobuf` 0.87.x; `avro` writes an Avro schema through the optional peer `tsp-avro` 0.4.x (`packages/tsp-asyncapi/package.json`, `docs/guide/protobuf-payloads.md`, `docs/guide/avro-payloads.md`). `tsp-avro` also writes `.avsc` files without an AsyncAPI document (`docs/guide/avro-schemas.md`) | Not run: the two peer packages were not installed |
| Architecture | Built on `@typespec/asset-emitter` (`package.json`, `README.md` "Architecture") | Direct AST traversal; `@typespec/asset-emitter` is in no dependency list (`README.md:32`) | Stated for both sides without a rating |
| Documentation site | Astro Starlight site in `website/` | VitePress site in `docs/`, English and Traditional Chinese (`docs/.vitepress/config.mts`); `.github/workflows/docs.yml` deploys it to GitHub Pages; the `gh-pages` head `f3f886c218` (2026-10-12T07:10:47Z) holds `index.html`, `guide/`, `reference/` and `zh-tw/` | Whether the site answers was not determined (section 7) |
| Examples | 16 directories under `examples/` (`website/src/data/stats.ts`) | 18 examples, each with the emitted document beside the source (`README.md` "Examples") | Counted |
| Runtime and versions | Node.js 20.11 or later, `@typespec/compiler` `^1.18.0`, package version 1.4.1 (`package.json`) | Node.js 22 or later, `@typespec/compiler` `^1.17.0`, versions 0.8.0 (`tsp-asyncapi`), 0.5.0 (`tsp-asyncapi-core`), 0.4.0 (`tsp-avro`); `README.md:30` calls all three packages pre-1.0 | Read from the manifests |

## 4. Run matrix

Both emitters compiled every spec with exit code 0 and no diagnostic. "AJV" and "parser" are the two checks of section 2.

| Spec | This emitter | `tsp-asyncapi` | What differed |
| --- | --- | --- | --- |
| A. One channel, send and receive, one schema | pass, pass | pass, pass | Same channel address, same two operations with `action: send` and `action: receive`, message referenced through the channel. This emitter adds `contentType` and `title` to `components.messages.OrderCreated`; key order differs |
| B. Request and reply | pass, pass | pass, pass | Same operation with `action: send`, request message `OrderStatusQuery`, `reply.messages` = `OrderStatus`. `tsp-asyncapi` adds `reply.channel` with a `$ref` to the request channel |
| C. Kafka, MQTT and WebSocket bindings | pass, pass | pass, pass | See the four rows below |
| C1. Kafka, all four levels | pass | pass | Same fields and `bindingVersion` values: channel `partitions`, `replicas`; operation `clientId`; message `key`; server `schemaRegistryUrl`. This emitter repeats the server binding inline on each server through a YAML anchor; `tsp-asyncapi` references `#/components/serverBindings/Multi` |
| C2. MQTT operation binding | pass | pass | Same `qos`, `retain`, `bindingVersion: 0.2.0` |
| C3. WebSocket channel binding | pass | pass | `tsp-asyncapi` wrote `method` and a `query` schema object. This emitter wrote the same when given the schema object (variant `ours-schemaquery`). Given the form used in `examples/websocket-chat/main.tsp` (`query: #{ room: "general" }`) it wrote `query: { room: general }` and reported nothing. `tsp-asyncapi` given that form reported `tsp-asyncapi/invalid-binding-field` and dropped `query`. The WebSocket binding schema in `@asyncapi/specs` 6.11.1 describes `query` as a schema that must be of type object with a `properties` key (`node_modules/@asyncapi/specs/bindings/websockets/0.1.0/channel.json`) |
| C4. Channel `$ref` for an address with parameters | pass | pass | This emitter writes `#/channels/devices~1%7BdeviceId%7D~1telemetry`; `tsp-asyncapi` writes `#/channels/devices~1{deviceId}~1telemetry`. The official parser resolved both |
| D. Reusable traits and parameters | pass, pass | pass, pass | This emitter wrote `components.operationTraits`, `messageTraits`, `parameters`, `correlationIds` and `operationBindings`, each declared by a decorator. `tsp-asyncapi` wrote `components.parameters.deviceId` (description from the `@doc` of the parameter property) and one `components.correlationIds` entry shared by two messages that state the same `@correlationId`; it has no traits. In C this emitter wrote `parameters.deviceId: {}` for an undeclared address parameter |
| E. `@typespec/versioning` | pass, pass | pass, pass | This emitter set `info.version: 2.0.0` from the latest enum value and also listed the `Versions` enum under `components.schemas`. `tsp-asyncapi` kept `info.version: 1.0.0` from `@info` |
| F. `x-` extension | pass, pass | pass, pass | `tsp-asyncapi`: two extensions under `info`, one on the channel, one on the operation, one on the message. This emitter: two on the document root, one on the operation, one on the message |

Every document in the matrix has `asyncapi: 3.1.0` and passed both checks.

Inputs: the spec for each side is `main.tsp` in `.cache/probes/compare/run/probes/<spec>/<ours|theirs>/` of the worktree that produced this record. That directory is not committed. The `tsp-asyncapi` specs use `@service`, `@info`, `@server`, `@message`, `@channel`, `@useServer`, `@send`, `@receive`, `@kafkaServer`, `@kafkaChannel`, `@kafkaOperation`, `@kafkaMessage`, `@mqttServer`, `@mqttOperation`, `@websocketChannel`, `@parameterLocation`, `@correlationId` and `@extension`. Where `tsp-asyncapi` has no equivalent (traits, a versioned `info.version`, an importer) the matrix records that instead of a substitute.

## 5. Statements on our pages before this record, and what they say now

Paths in the first column are relative to the root of this repository.

| Where | Statement before | Finding at the pin | Statement now |
| --- | --- | --- | --- |
| `README.md`, table header | "as of 2026-08" | No check behind that date on the page | `tsp-asyncapi` 0.8.0 (checked 2026-12-13), plus a line naming commit `44e2aee1f1` and this record |
| `README.md`, `website/src/data/sections.ts`, `website/src/content/docs/related-tools.md` | AsyncAPI version "3.0.0" | 3.1.0 | "3.1.0" |
| Same | Protocols "13, hand-written" | 13 protocols with dedicated decorators; field rules in TypeScript source files, no declared `@asyncapi/specs` dependency | "13 protocols with dedicated decorators", plus "field rules kept in TypeScript source files" on the README |
| Same | Reusable components "Not supported" | No traits; the emitter writes parameter, correlation ID and binding components itself | "No traits; the emitter writes parameter, correlation ID and binding components itself" |
| Same | Multi-file output "Not supported" | One document; `.proto` and `.avsc` files with the previews | "One document; .proto and .avsc with previews" |
| Same | `@typespec/versioning` "Deferred" | Not supported; its README says "TBD" | "Not supported (its README lists it as TBD)" |
| `README.md` | Generic models: a dash as the whole cell | The same naming rule is documented | "`Page<string>` becomes `PageString`" |
| Same | `x-` extensions "Planned" | `@extension` is declared | "`@extension` on `info`, channels, operations and messages" |
| Same | Output validation "15 property tests" | 43 `fc.assert` calls; emitted documents are validated with the official parser in tests | "The official `@asyncapi/parser` in its test suite" |
| Same | Importing "Not offered" | No importer found | "No importer in 0.8.0" |
| `website/src/data/sections.ts`, `website/src/content/docs/related-tools.md` | Compile-time checks "deferred", "36 diagnostics" on our side | 120 documented codes and a linter rule set on their side; 44 codes on ours | "diagnostics and linter rules" against our "diagnostics" |
| `website/src/data/sections.ts` | Hand-written YAML, output validation: "Spectral, at best" | Not a property of the document: any validator can be run on a hand-written file | "separate tooling" |
| `website/src/components/ComparisonSection.astro` | "checked October 2026" | No check behind that date on the page | "tsp-asyncapi 0.8.0, checked 2026-12-13" |
| Same | "no other workflow proves, on every build, that the emitted document passes the official AsyncAPI 3.1.0 JSON Schema" | Cannot be evidenced for other workflows; the `tsp-asyncapi` test suite validates with the official parser | Replaced by the result of section 4: on six specs every document of both emitters passed both validators |
| `website/src/content/docs/related-tools.md` | "Choose the other emitter if its 3.0 output or its docs site matters more ..." | The output is 3.1.0 | A sentence that lists what each emitter offers |
| `website/src/content/docs/faq.mdx` | The answer names neither the Import CLI nor a date, and implies only this emitter targets 3.1.0 | See section 3 | The answer lists both sides per capability, names the Import CLI, the date and the version; the JSON-LD text of that answer is updated |
| `website/src/content/docs/getting-started/migration.md` | "Expect diagnostics for anything the previous emitter accepted silently" | Not evidenced, and reversed in one case: `tsp-asyncapi` reported `invalid-binding-field` for a `query` value that this emitter passed through (row C3) | Names the diagnostic codes this emitter reports |

Not changed: `docs/adr/0003-asyncapi-importer-architecture.md:94` states that `tsp-asyncapi` is the name of a competing npm package, which is true, and `docs/drafts/issues-2026-12-05/17-import-docs-gaps.md` is the draft of issue #326.

## 6. Not determined

1. Whether the `tsp-asyncapi` documentation site answers. Two fetches from this machine (`https://tsp-asyncapi.marvinhsu.dev/` and `https://marvin-hsu.github.io/tsp-asyncapi/`) returned HTTP 526. The built pages exist on the `gh-pages` branch.
2. Protobuf and Avro output of `tsp-asyncapi`: not run, the optional peers were not installed.
3. Generic model naming: read from documentation on both sides, not run.
4. Total test counts of `tsp-asyncapi`: only static counts of files and calls were taken.
5. `tsp-avro` as a standalone `.avsc` emitter and the `tsp-asyncapi/testing` export: not run.
6. The release in which the `asyncapi` field of `tsp-asyncapi` output changed from 3.0.0 to 3.1.0, and whether an earlier release emitted 3.0.0 at all. The README sample shows 3.1.0 at every tag read, starting with `v0.1.4`.
7. `dist/` of the installed `tsp-asyncapi` packages against the sources of the pinned commit: only `lib/main.tsp` and `README.md` were compared.
8. Behaviour of `tsp-asyncapi` outside the six specs of section 4.
