# Roadmap

> Long-term direction and raw ideas. Items here are NOT actionable tasks.
> When an idea is refined into bounded work, it moves to TODO_LIST.md.
> See FEATURES.md for the honest feature inventory; CHANGELOG.md for release history.

## Current State

v1.5.0 is the current release (public API frozen under semver since 1.0.0).
The emitter produces AsyncAPI 3.1 output that is validated against the
official JSON Schema in every test that reads a document. **32 decorators**
are declared in `lib/main.tsp` (20 core + 12 reusable-component), plus
**16 TypeSpec stdlib constraint and metadata mappings** in
`src/constraint-mapper.ts`. **45 diagnostic codes** (26 error + 19 warning),
all compile-time validated. Full protocol binding support for all **22
AsyncAPI protocols** (auto-generated from `@asyncapi/specs`) with
auto-versioning, key normalization, field-level validation, placement
validation, and spec-correct field placement for `@protocol` config
(kafka/mqtt/ws). Model inheritance emits `allOf`, a discriminated union
emits `oneOf` with the `discriminator` keyword, template instantiations
emit under stable argument-derived names (`Page<User>` → `PageUser`), and
nullable, array, indexed and template shapes keep their schema. An
operation's parameters that are not channel parameters are its messages,
and its return type is the reply. `typespec-asyncapi-import` turns a local
AsyncAPI 3.1 document into TypeSpec. `@encodedName`, `@jsonSchemaExtension`,
`@extension`, and `asyncapi-id` are supported. `@typespec/versioning` is
integrated for `info.version`. Mixed programs (REST via
`@typespec/http`/openapi3 + events via this emitter) get
route-table-based ownership with signaled exclusions. **17 runnable
examples** compile clean in CI (`pnpm run check-examples`), and two
fast-check property suites lock emitter invariants. Test and coverage
figures are derived at every website build (`website/src/data/stats.ts`)
and recorded per release in `FEATURES.md`. Cross-emitter shared module
(`src/shared/`) exports `JsonSchema`, `extractValue`, `intrinsicToSchema`,
and `AsyncAPISchemaEmitter` for reuse.

---

## Themes

### 1. Spec Compliance Depth

Push toward complete AsyncAPI 3.1 coverage — every field, every binding, every edge case.

Raw ideas:

- ~~Support multi-format schemas (`schemaFormat`, Avro/Protobuf payload)~~ SHIPPED 2026-11-23 (v1.5.0): `@message` raw `payload` + `schemaFormat` emit the 3.1 Multi Format Schema Object wrapper; no separate decorator needed
- ~~Reusable server definitions (`components.servers`)~~ SHIPPED 2026-11-23 (v1.5.0): `@reusableServer` + `@useChannelServer` resolution preference
- Reactive streaming patterns — server-sent events (SSE), WebSocket subprotocol negotiation, Kafka consumer group rebalance semantics
- ~~Message correlation — support `@correlationId` on operations~~ SHIPPED 2026-11-23 (v1.5.0): Operation target applies the correlation to every referenced message
- ~~Top-level `defaultContentType` validation~~ SHIPPED (the MIME regex + `invalid-default-content-type` diagnostic exist; negative tests locked 2026-11-23)
- Honor `@messageId` when `@publish` supplies `messageType` — publish/subscribe operations reuse the shared message-key resolution
- ~~Dedicated `@externalDocs` decorator~~ SHIPPED 2026-11-23 (v1.5.0): Operation/Model/Namespace targets

### 2. Developer Experience

Make the emitter a joy to use and maintain.

Raw ideas:

- Add a docs-entropy CI guard that flags when living docs drift from code counts (e.g. test count in FEATURES.md vs `vitest run` output)
- Mixed-program strictness (2.0): remove the namespace-geometry fallback for bare-operation ownership — route-table facts or explicit decoration only (`bare-op-inference-deprecated` is the removal signal)
- Upstream watch: [microsoft/typespec#12105](https://github.com/microsoft/typespec/issues/12105) (filed 2026-10-03) — verb-less implicit-GET friction in mixed programs; if http adds a warning or changes its fallback, our route-facts and warnings simplify
- Split `./shared` subpath into neutral (`./shared`) vs AsyncAPI-bound (`./asyncapi`) entry points so neutral consumers pay zero AsyncAPI runtime cost; with it, decide whether the shared entry point re-exports `encodedPropertySchema`, which only `src/intrinsic-mapping.ts` exports today (docs/status/2026-12-02_10-08:108)
- Evaluate knip for the frozen public API surface — detect dead exports behind the semver freeze
- Document which `@parameter`/`@reusableBinding` config fields are unreachable via TypeSpec `#{}` syntax (`enum`, `const`, and other reserved keywords cannot be property keys in value literals)
- Process ideas from the 2026-11-04 playground report: a fast pre-commit subset for website-only edits, a commit message text for daemon commits that span several logical units, and a watch on Astro's `<script>` bundling behavior that the playground relies on
- Import CLI: groupable warnings behind a `--quiet` switch, so that a clean import prints nothing and a scripted one can ask for a single warning group (docs/status/2026-12-06_02-01:235, docs/status/2026-12-04_17-46:107)
- Import CLI: `--stdout` and `--output-file` options, to look at the generated TypeSpec before it is written (docs/status/2026-12-02_06-19:182)

### 3. Architecture

Keep the codebase honest as it grows.

Raw ideas:

- Type safety: tighten `OperationObject.action` to required, add `SecurityScheme.description`
- Type safety: a `NameMap<T>` type for the name-keyed context maps in `src/builders/types.ts` (`channels`, `operations`, `messages` and the rest); their lookups go through `getOwn` and `setOwn` in `src/domain/name-map.ts` since `1c48a92e`, and the type would turn a plain access into a compile error (docs/status/2026-12-06_02-01:213)
- Type safety: replace the `ProtocolBindings` record with protocol-specific discriminated unions so binding-key/protocol mismatches fail at compile time
- Type safety: replace the diagnostic `messageId` as-default cast with conditional types or overloads preserving per-code message IDs
- Type safety: narrow `ParsedAsyncAPIDocument.asyncapi` from `string` to the supported AsyncAPI 3.1 literal
- Move generic utilities (`applyOverrides`, `collectNamesInto`) to a shared `src/util/` module
- ~~Property-based testing infrastructure~~ — DONE: fast-check suite (`test/property/emitter-properties.test.ts`, 6 invariants, `FC_SEED` reproduction)
- ~~TypeSpec 1.14.0 upgrade~~ — DONE: repo now pins `@typespec/compiler` ^1.15.0

#### EFv1 (`@typespec/asset-emitter`) containment and eventual removal

Research findings (2026-08-21, from primary sources):

- `@typespec/asset-emitter` package description says "to be replaced by the new
  emitter framework" — terminal, but slowly.
- EFv2 (`@typespec/emitter-framework`, merged to typespec main 2025-03, now
  0.20.0-still-0.x) is built on alloy-js + tree-sitter: its design center is
  source-code emitters (js/csharp/java/python clients). Only those use it.
- Microsoft's own data-document emitters (`openapi3`, `json-schema`) still use
  EFv1 on typespec main TODAY. EFv1 lives as long as openapi3 lives.
- Our exposure is confined: 3 files import it, 480 lines total
  (`schema-emitter.ts` 399, `schema-generator.ts` 55, `extract-value.ts` 26).
  `schema-ref.ts` (109 lines, no import) mirrors EFv1's declaration naming,
  so the rewrite blast radius is 4 files / 589 lines.
  `extract-value.ts` exists only to fight EFv1's `EmitEntity`/`Placeholder`.
  The document pipeline (11 builders) never touches asset-emitter.

Plan:

1. **Contain (v0.3.0): DONE.** ESLint `no-restricted-imports`
   bans `@typespec/asset-emitter` everywhere under `src/` except the
   three-file schema seam (`schema-generator.ts`, `schema-emitter.ts`,
   `extract-value.ts`); the document pipeline (11 builders) never touches
   asset-emitter. CI enforces it via `pnpm run lint`.
2. **Monitor:** the trigger is `openapi3`'s package.json gaining
   `@typespec/emitter-framework` (or asset-emitter being marked deprecated on
   npm). Check quarterly.
3. **Rewrite (when the trigger fires; a minor version, because the public
   API is frozen since 1.0.0 and the output stays locked by golden files):**
   replace the `TypeEmitter` subclass (18 overrides, `src/schema-emitter.ts`)
   with a direct recursive type-to-JsonSchema walker. Kills `extract-value.ts`,
   the Placeholder gotchas, the deprecation risk, and neutralizes the
   competing emitter's only architectural differentiator. The test suite +
   golden files + AJV validation de-risk this specifically. Must preserve:
   declaration dedup/naming (including template instantiation names — check
   golden files for current naming), circular-ref handling (in-progress set),
   and the `src/shared/` public API.
4. **Never adopt EFv2** for this emitter — wrong tool for data documents.

### 4. Ecosystem Integration

Connect to the broader TypeSpec and AsyncAPI ecosystems.

Raw ideas:

- OpenAPI 3.x cross-emitter type sharing — `src/shared/` module is complete and tested; no external consumer exists yet. Building a separate OpenAPI emitter would be a multi-day project.
- `@asyncapi/generator` actual CLI testing — structural tests exist but the real generator has never been run against emitter output (Bun incompatibility with `@asyncapi/parser`'s Spectral ruleset)
- `--version` projection support — emitter currently always emits the latest version, ignoring TypeSpec's version projection flag
- Upstream schema-to-TypeSpec entry point: propose a supported conversion entry point in `@typespec/openapi3` that both importers share (alternative 2 of ADR 0003) (docs/status/2026-12-02_06-19:187)

### 5. Demo video (epic seed, storyboarded 2026-09-19)

- **30-second demo.mp4** for the website hero. Storyboard: (1) 0–5 s
  terminal `npm i -D @larsartmann/typespec-asyncapi`; (2) 5–15 s a `.tsp`
  file with an AsyncAPI spec on the left, emitted AsyncAPI YAML appearing
  live on the right; (3) 15–25 s the emitted spec validated against a real
  broker config; (4) 25–30 s site + repo card. Production is multi-hour
  creative work (HyperFrames pipeline; see emeet-pixyd
  `website/emeet-pixy-demo/` for the pattern) — the storyboard above is the
  whole near-term commitment.

---

### 6. Website expansion (raw ideas from the 2026-10-23 overhaul backlog)

- Generated references: decorator reference from `lib/main.tsp`, diagnostics reference from `src/lib.ts`, emitter-option reference from the options interface, and the option rows of the import CLI reference page from its `parseArgs` config instead of the lock against the `--help` output in `test/importer/cli-reference.test.ts` (docs/status/2026-12-06_02-01:234)
- Favicon for dark tab bars: a variant through an SVG `prefers-color-scheme` media query inside `website/public/favicon.svg` (docs/status/2026-11-04_17-42:151)
- Brand rasterization without `sharp`: evaluate the resvg CLI so brand PNGs require no native `sharp` build (docs/status/2026-11-04_17-42:155)
- Explainers: AsyncAPI 3.0 vs 3.1, "TypeSpec vs hand-written YAML", protocol series (Kafka/MQTT/WebSocket)
- Troubleshooting page keyed by diagnostic code; security/supply-chain page; support/maintenance policy page
- Glossary/domain-language page; printable one-page cheatsheet; docs IA landing; "Start here" persona paths
- Versioned docs + version selector; TypeDoc API reference
- Weekly external-link monitoring; cspell + markdownlint in CI
- Playground/hero UX ideas: share-permalink (hash-encoded source), engine-load retry with backoff, loading progress with byte size, a fifth intentionally-failing example teaching diagnostics, inline explainer for unsupported-but-valid stdlib imports, decorator-to-line diff affordance; from the 2026-11-04 playground report: Ctrl or Cmd+Enter compiles, a dirty indicator when the editor leaves the selected example, an IME composition probe, a long-line scroll-sync probe in a browser, a JSON output chip, diagnostics linked to editor lines, an aria-live announcement probe beyond the status region, editor content persisted in localStorage, scroll reset when the example is switched, a focus order review for the two panes, a copy-as-JSON variant, the highlight cost of a 1,000-line paste, and content-visibility for below-fold sections
- Highlighter rules (2026-11-04 playground report): comments (`//` and `/* */`), YAML booleans and null, `#{}` value literals and decorator arguments; split `website/src/lib/highlight.ts` per language when the rules grow

### 7. Owner decisions in one sitting

C37 of the 2026-12-06 plan (`docs/planning/2026-12-06_05-37_SUPERB-post-1.4.0-correctness-first-and-backlog-drain.md`). One message to Lars Artmann, who decides each one; every answer becomes a task or a close. The rows to change are in TODO_LIST.md. (also from docs/status/2026-12-18_16-39:139).

- **Owner decisions in one sitting**: the npm-surface part of ADR 0002, protection of master against direct pushes, the Dependabot automerge policy, the CI deploy workflow and its `FIREBASE_SERVICE_ACCOUNT` secret, the `/guides` index, the `docs/_archive/` policy, `global.out.css`, `scripts/ns-test/`, the 1.0.0 announcement, the Spectral comparison copy, and the three questions of the 2026-12-06 02-01 report, the playground editor scrollbar (hidden, or a synced visible one), and whether the playground grows into an emitter-options surface (JSON and split-schemas chips), and where the question of decision 3 (2026-12-11) goes, because GitHub Discussions are switched off on the repository (docs/status/archived/2026-12-12_02-16:151 and :192, 2026-12-10_21-10:147 and :169, docs/status/archived/2026-12-10_01-03:160), and whether the owner accepts the narrowed compiler peer range (`^1.18.0` then, `^1.19.0` since `6f9bb895`; 1.5.0 is tagged and staged with it, still unapproved on npm) in a minor release, the open half of the third question of the 2026-12-10 01-03 report (docs/status/archived/2026-12-10_01-03:166), docs/status/archived/2026-12-15_08-05:159 and :160, docs/status/2026-12-09_02-27:202), and whether the import path gets a website video (docs/status/2026-12-06_02-01:236), and if the Import CLI remains strict or grows a skip mode for unsupported input (`--skip-unsupported`; it shipped strict on 2026-12-04) (docs/status/2026-12-02_06-19:180).

## Non-Goals

- We do NOT aim to replace the AsyncAPI specification itself
- We do NOT generate code (use AsyncAPI generator for that)
- We do NOT support AsyncAPI 2.x output (3.1 only)
- We do NOT build a VS Code extension (the TypeSpec VS Code extension already provides IDE support)
- We do NOT convert AsyncAPI 2.x specs to 3.x (use the official AsyncAPI converter)
- We do NOT build a plugin architecture for community protocol bindings (protocol bindings are defined in code, not extensible at runtime)
