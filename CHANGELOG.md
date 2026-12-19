# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- Browser tests for the playground editor on chromium, firefox and webkit: the
  compiler is requested only once the section is in view, typed input
  recompiles after the 350 ms debounce, the highlight follows the editor's
  scroll, an invalid spec shows the compiler's diagnostics, and the reset
  button and the example chips work.
- Every documentation page of the website ends with a feedback prompt ("Was this
  page helpful?") whose link opens a new GitHub issue prefilled with the page
  address. The website build now also fails when a documentation page renders
  none of its content, and the website gate fails when the rendered Markdown of
  a page is empty, whether or not that page has section headings.
- `pnpm run review:shots` in `website/`: screenshots of the built site at three
  widths for a visual review, one per section of the landing page plus the page
  actions, the feedback prompt and two social cards.
- Every documentation page of the website offers its Markdown: a "View as
  Markdown" link and a "Copy as Markdown" button next to the title. The text
  is the page's section of `llms-full.txt`, written per page at build time.
- Every command of the documentation that installs or runs a published package
  is shown as one tab per package manager: npm, pnpm, yarn and bun. The chosen
  tab carries over between pages, and the quick start now opens with the
  install step its how-to data already declared. Commands that work on this
  repository stay in pnpm.
- Every documentation page of the website carries structured data for search
  engines: a `TechArticle` and a `BreadcrumbList` from the home page to the
  page. The FAQ and the quick start keep their own FAQ and how-to data and get
  the breadcrumb. The website gate reads every built page and fails when one
  of them is missing.
- `examples/unknown-payload`: an `unknown` payload as a message and as a
  property, emitted as `{}`, the schema that accepts every value. Its README
  states when to use `unknown` and what a consumer must do with such a
  payload.

### Fixed

- The website named the version of `package.json` as the version on npm (it read
  `v1.5.0 on npm` while npm served 1.4.1). The badge, the footer and the
  structured data now name the version the npm registry serves as `latest` when
  the site is built, and show none when the registry does not answer.
- The social card of a page with a two-line title and a long description cut off
  its last line. The description is now shortened to fit the card.
- On tablets and phones the code panes of the landing page cut long lines at the
  right edge. Lines now wrap, and the two panes stack below 1024 pixels.
- The default and the examples of a boolean that `@encode` writes as a string
  are strings too: `@encode(string) active: boolean = true` emits
  `default: "true"`. The compiler serializes the boolean as it is, while the
  property's schema says `type: "string"`.
- Sixteen TypeSpec code blocks of the README and the website documentation did
  not compile as printed: commas were missing in value literals, definition
  decorators sat on an operation instead of on a namespace, operations named
  models the page never defined, and one example put `@server` on an operation.
  Every block compiles now, and the quick-start and README output blocks are
  the emitter's output (they showed the title `MyAPI` for a program without a
  `@service`). A test compiles each block and compares each output block with
  what the emitter writes.
- A channel cannot be keyed by whitespace only or by a string with a line
  break (#359). `@channel("   ")` reports `missing-channel-path` with
  `Operation 'publish' has a @channel address of whitespace only. Give the
channel a real address.`, and a control character in the address or in the
  ID reports `invalid-channel-id` and names the code point, for example
  `U+000A`. Both used to become the channel key of the document with no
  diagnostic. An ID with spaces stays allowed.

### Changed

- The website's browser tests run on three engines in CI (chromium, firefox and
  webkit, chromium only before). The dev shell provides the three browser
  builds through the flake input `nixpkgs-playwright`, and a missing browser
  build stops a test run before the first test with the missing paths and the
  fix.
- The website builds with Starlight 0.43.3 and sharp 0.35.6. Starlight 0.43.0
  changes how component styles are scoped; the site keeps the previous
  strategy, so its appearance is unchanged.
- The test and website build dependencies moved inside their ranges (lockfile
  only): astro 7.5.2, vitest 5.1.2, fast-check 4.11.1, html-validate 11.29.0,
  `@types/node` 26.6.12, `@astrojs/sitemap` 3.7.8. Two stay back on purpose:
  jsdom at 31.0.1 because 31.3.0 fails under the coverage run, and
  `@playwright/test` at 1.65.1 because nixpkgs does not package the browser
  builds of 1.66.0 yet and the dev shell provides the nixpkgs builds.
- The package is built and tested with `@typespec/compiler` 1.19.0, and its
  peer ranges moved with it: `@typespec/compiler` and `@typespec/openapi3`
  `^1.19.0`, `@typespec/versioning` `^0.89.0` (`@typespec/asset-emitter` stays
  `^0.79.3`). With that compiler the example and the default of a number that
  `@encode` writes as a string are strings, as the schema says:
  `@encode(string) count: int32 = 7` emits `default: "7"` (it was `7`).
- **A union of models is emitted as `anyOf` unless it is tagged (#357).** A
  TypeSpec union is inclusive: a value belongs to it when it matches at least
  one variant. Two models whose shapes overlap (`{ a: string }` and
  `{ a: string; b: string }`) both match `{ a, b }`, and the `oneOf` written
  so far rejected that value. A union whose variants each require a property
  with their own literal values keeps `oneOf`, because no value matches two of
  its variants (a result with `status: "success"` or `status: "error"`); the
  two keywords accept the same values there. An encoded property name and a
  literal union count as they are written.

- A regression test keeps a property's constraint and doc to itself when two
  properties share one type: the emitter clones a shared schema before it
  applies a property's decorators, and the test fails when that clone is
  removed.
- `semver` is overridden to `^7.8.6` (GHSA-rfgr-cjwv-66j6, ReDoS in range
  parsing). `@typespec/compiler` pins 7.8.5 exactly; 7.8.6 is the first
  patched version. The override reaches the development tree only.

## [1.5.0] - 2026-12-15

### Added

- The Import CLI imports several messages that share one payload schema
  (#318). Each message becomes a model that `extends` the schema and carries
  its own `@message` metadata; a message named like the schema is the model
  itself. Several messages over a schema that is not an object are rejected.
- Import CLI infers `type: object` (#316): a schema that declares
  `properties`, `required` or `additionalProperties` but no `type` is
  imported as an object that keeps those keywords, whether it is a named
  entry under `components.schemas`, a nested property schema, or the inline
  payload of a message. Before, a named schema without `type` stopped the
  whole import with the error
  `A named schema requires a supported, explicit non-null type.`, and a
  nested one became `unknown` with a warning for each dropped keyword. Each
  inferred schema now reports one `normalized-value` warning with its JSON
  pointer:
  `Schema declares no type; imported as an object from its keywords.` A named
  schema with neither a supported type nor object keywords is still rejected,
  and an unsupported `type` such as `unset` is rejected even next to object
  keywords.
- The Import CLI keeps the channel keys of a document (#319). A channel
  whose key differs from its address is written as
  `@channel("accounts/registered", "registrations")` instead of losing its
  key with a warning, and two channels that share an address both import,
  each with its own key. A key named like `constructor` or `toString`, or
  empty, is rejected when it differs from its address.
- `examples/imported-spec`: a hand-written AsyncAPI 3.1 document, the
  TypeSpec the Import CLI writes for it, and a README that walks the round
  trip and lists the four contract differences to the re-emitted document
  (#327). A test locks `main.tsp` to the exact output of the Import CLI and
  the README to the one warning the import prints.
- Messages that share one payload model are two models that extend it (#318).
  The schemas guide and the domain language state the rule, a decision record
  compares it with a payload decorator, and a compliance test locks the output:
  two messages with their own content type and one declaration of the payload
  schema.
- Test locks for five gaps of the suite: enum arrays and the
  standard collection templates, ids with spaces and special characters, the
  ownership fallback of a mixed program without a route table, the `./shared`
  export resolved from the published files, and both emitters of one program
  validated together.
- Import CLI: `--version` prints the version of the installed package and
  exits successfully (#324). It also wins over `--help` when both are given.
- `info.description` falls back to the `@doc` of the service namespace when
  no `description` emitter option is given (#315). Before, a `@doc` on the
  namespace was never emitted and the option was the only way to set the
  document description. The option still wins when both are present, and
  `info` carries no `description` when neither is given. The emitter options
  reference page documents the precedence.
- `pnpm run release:preflight`, run inside `nix develop` once the new version
  is pushed: the checks a tree must pass before it is tagged, stopping at the
  first failure with the problem and its fix. It
  verifies a clean working tree, a checkout on `master` that equals
  `origin/master`, TypeScript 6.0.3 pinned in both manifests, a release tag
  that does not exist yet, a lockfile in sync with the manifests, a clean
  `pnpm audit`, an install of the npm-managed `website/video` package with
  `npm ci`, and the `verify`, examples and website gates. It then warns about
  open dependency pull requests that would not be in the release. It never
  tags or publishes.
- The website deploy checks the deployed site: `website/scripts/check-live-headers.mjs`
  (also `pnpm run check:headers`) requests eight URLs and fails when one does
  not answer 200 with exactly the headers `firebase.json` configures. It
  runs as the last step of `nix run .#deploy-website`, and
  `website/README.md` has the post-deploy checklist.
- Toolchain guards: `package.json` pins the package manager (`pnpm@12.9.0`
  with its integrity hash, and every workflow installs that version instead
  of `latest`), the unused `tsx` devDependency is gone, vitest
  ignores `test/**/tmp-*.test.ts` scratch files, and a unit test fails when
  `pnpm-workspace.yaml` gains a `minimumReleaseAgeExclude` entry, when the
  pin is missing or when `tsx` comes back.
- Three more CI jobs: `pnpm audit` fails the build on an advisory without a
  documented dismissal, a treefmt check fails the build on an unformatted
  file, and the `website/video` package is installed from its lockfile, which
  no job exercised before (#321).

### Fixed

- The Import CLI writes a document that compiles when a message carries more
  than its payload over a scalar (#351). `@message`, `@messageId` and the
  other message fields apply to models only, so a message with a
  `contentType`, `summary` or `headers` over a scalar payload produced
  `@message` on a scalar, which the compiler rejects. Such a message is
  imported with its payload only (`scalar Reading extends string;`), and
  every other field is reported with an `unsupported-field` warning at its
  pointer. An array payload is a model and keeps its fields.
- A model keeps the shape of a base that has no declaration (#355).
  `model Sub extends Lookup<{ a: string }> {}` lost the record of its
  base: the `allOf` entry listed the base's properties without
  `additionalProperties`, so an object with extra keys failed validation.
  An instantiation without a declarable name that has a base, such as
  `A<{ x: string }>` where `A<T> extends B<T>`, lost the base altogether,
  as a property type and as a message payload. Both carry the base's whole
  schema now, its indexer, its array shape and its own base included.
- A model declared with `is` over an array is emitted under its name (#356).
  `model Measurement is string[]` was referenced as
  `#/components/schemas/Measurement` by a message and by a property, but
  never declared, so the document carried a dangling reference. It is
  `{ type: "array", items: { type: "string" } }` now. The Import CLI writes
  this shape for a message over an array payload, so an imported document
  with one round-trips.
- A union with an unnamed variant keeps every variant in a message payload
  (#353). `{ x: string } | null` as a return type or a parameter emitted a
  payload of `{ type: "null" }`, and so did `"a" | null`; `"a" | "b"` and a
  union of two anonymous models emitted an empty schema; `{ x: string } | Item`
  emitted only the message `Item`. A union whose variants all have a name
  still gives one message per variant (`Item | null`); any other union is one
  message whose payload is the schema of the union, the same schema it has as
  a property.
- A nullable anonymous model, indexed generic or array base keeps its shape
  (#350). `lit: { a: string } | null` emitted the object without its
  properties, `Lookup<{ a: string }> | null` lost the instantiation beside
  `additionalProperties`, and a model that extends an array
  (`model Ext<T> extends Array<T> {}`) was an empty object. Each carries its
  full schema now, and a model that extends an array is that array, declared
  under its own name when it has one. No `allOf` is written for it: the
  compiler forbids properties beside the array. The YAML text of a document
  that uses one array type both on its own and as nullable can differ in
  anchors and aliases; the parsed document is the same.
- A union with an `unknown` variant accepts every value (#352).
  `unknown | null` was emitted as `anyOf: [{ type: string }, { type: null }]`,
  so a number failed validation; it is `{}` now. Equal variants are written
  once (`null | null`, `Item | Item`, an enum with two equal values), and a
  union left with one variant is emitted as that variant: a named union of
  one model is a `$ref` instead of `oneOf: [{ $ref }]`.
- An enum member used as a type is emitted as its value (#352).
  `op send(): Status.active` gave `{ type: "string" }`, which accepts any
  string and the string form of a numeric member; it gives
  `{ const: "active" }` now, and `Status.code | null` with a numeric member
  gives `anyOf: [{ const: 7 }, { type: "null" }]`. A type the emitter cannot
  map is `{}` now instead of a fabricated `{ type: "string" }`.
- An unquoted `version` in `tspconfig.yaml` no longer breaks the document
  (#354). `version: 1.10` is read as the number 1.1 and was written as
  `version: 1.1`, a number where AsyncAPI 3.1 requires a string, with no
  diagnostic. It is written as the text `"1.1"` now and reported once:
  `Emit option 'version' is the number 1.1; info.version is written as the
text "1.1". Quote the value in tspconfig.yaml (version: "1.10.0"): an
unquoted 1.10 is read as the number 1.1.` A value that is neither a
  string nor a number is ignored and reported; the version then comes from
  `@apiVersion` or is `1.0.0`. The option row of the reference page says
  that the option is the version of the document; it called it the AsyncAPI
  specification version. The registry now holds 45 diagnostic codes
  (26 error + 19 warning).
- A binding field that the AsyncAPI specification defines as a schema is
  checked (#349). `query: #{ room: "general" }` on a WebSocket channel used
  to be written into the document as if it were a schema; it now reports
  `invalid-binding-field` with the form to write. The same rule covers the
  `headers` and `query` fields of HTTP, JMS and AnypointMQ, `key`, `groupId`
  and `clientId` of Kafka and `correlationData` of MQTT, and it applies to
  `@protocol` values too, which were never checked. Every
  `invalid-binding-field` warning now says what was received and what was
  expected; it used to end after `has invalid value.`
- A numeric enum no longer declares `type: "string"` beside its values
  (#344). The type follows the member values: all strings give `string`,
  integers give `integer`, other numbers give `number`, and a mix gives no
  `type`. String enums and string-literal unions are unchanged.
- A nullable array property is an array beside `null` (#345).
  `tags: string[] | null` used to be a map of strings. An integer indexer now
  gives `{ type: "array", items }`, a string indexer keeps
  `additionalProperties`, and `Record<T>` is unchanged.
- `@visibility(Lifecycle.Delete)` and `@visibility(Lifecycle.Query)` are no
  longer silently ignored (#314). A `@visibility` or `@removeVisibility` value
  other than `Lifecycle.Read`, `Lifecycle.Create` and `Lifecycle.Update`,
  including any value of a custom visibility class, reports the new warning
  `unmapped-visibility`: one per unmapped value, and only once per decorator
  when the property is emitted more than once, for example through a spread
  or a shared alias. `@invisible(<class>)` reports the same code with a
  message of its own, and the property stays in the schema without a
  `readOnly` or `writeOnly` marker. Only decorators you wrote are reported:
  visibility that another library sets programmatically (such as `@query`
  from `@typespec/http`) and properties that are not emitted stay silent.
  The mapping itself is unchanged: `Lifecycle.Read` still gives
  `readOnly: true` and `Lifecycle.Create` or `Lifecycle.Update` still gives
  `writeOnly: true`. It is now documented as a table in the schema guide, and
  an expected case can be silenced with
  `#suppress "@lars-artmann/typespec-asyncapi/unmapped-visibility"`.
- The emitter options reference page (`/reference/emitter-options`) listed 7
  of its 12 options: `contact`, `description`, `externalDocs`, `license` and
  `termsOfService` were missing. It lists every option now, and its drift
  test fails when a row is missing.
- The Import CLI says what it rewrote and why it failed (#329). A namespace
  it cannot emit as written, given with `--namespace` or derived from the
  API title, is reported with one `normalized-value` warning that names both
  names: `Namespace "1abc" is emitted as "Service_1abc".` A file it cannot
  read prints one sentence with the path and the fix for a missing file, a
  directory and an unreadable file, instead of Node's errno text. A document
  that is not valid YAML or JSON reports the parser's code and position
  (`MISSING_CHAR at line 1, column 61.`) instead of echoing the input, and
  so does an alias that names no anchor. A warning without a location now
  prints no `#`: `warning normalized-value: <message>`.

### Changed

- The LLM files no longer carry Starlight's screen-reader heading anchors
  (`[Section titled "…"]`), 119 of them in `llms-full.txt` and 119 in
  `llms-small.txt`; `llms.txt` is unchanged. The website gate fails when
  such an anchor reaches one of the three files.
- More tests check emitted documents against data, not only against their
  shape. Two end-to-end suites (channel ids with split schemas, nested
  schemas) now validate their document against the AsyncAPI 3.1 schema, the
  golden locks cover intrinsic and nullable schemas byte for byte, and nine
  compliance tests validate instance data: a number passes a numeric enum and
  its string form fails, an array passes `string[] | null` where a map fails.
  A return type of `never` carries an unconstrained payload and `void` none.
- The landing page hero has contract tests: adversarial highlighter fixtures
  (quoted keys, `#` inside strings, block scalars, anchors, multi-byte
  characters) and a test that the Copy button puts exactly `heroAsyncAPI` on
  the clipboard.
- Status reports of 2026-11-04 and 2026-12-12 are harvested: the playground
  report is archived with a verdict for each of its 81 items, the newer report
  has its nine, and 14 follow-up rows in `TODO_LIST.md` name the commit that
  closed them (#322, still open for the remaining reports).
- The comparison with `tsp-asyncapi` is verified against a pin (#326). npm
  0.8.0 (published 2026-10-12, commit `44e2aee1f1`) is a 3.1.0 emitter with
  its own diagnostics and linter, `x-` extensions, generic model naming,
  Protobuf and Avro payload previews and a documentation site; it has no
  traits, no multi-file document output, no `@typespec/versioning` support
  and no importer. The README table, the landing page, the FAQ, the
  related-tools page and the migration guide state these facts instead of
  the August comparison, and
  `docs/analysis/2026-12-13_tsp-asyncapi-comparison-evidence.md` records
  the evidence: six specs compiled with both emitters, every document valid.
- Inside the Import CLI, the channel, message and schema code lives in six
  files of at most 212 lines instead of two files at the 400-line limit
  (#328); the output of the CLI is unchanged.
- Lighthouse CI fails its job on the budgets that do not depend on the
  runner: accessibility (0.95), best-practices (0.9), SEO (0.9) and the two
  resource-size budgets were warnings and are errors now. The performance
  score, LCP, CLS and TBT stay warnings, and the 404 page is not judged on
  SEO because it is `noindex` by design.
- Operation parameters are messages (#332). An operation's parameters that
  do not name a `{placeholder}` of its channel address are the messages the
  operation sends or expects, in declaration order, and the return type is
  the reply. Before, parameters were ignored: `op publish(data: Event): void`
  emitted a message without a payload, and the request of a request and
  reply operation was missing from the document. A declared model keeps its
  name as the message key (a discriminated base expands to one message per
  derived model); any other type is an inline payload named after the
  operation and the parameter (`publishData`). When an operation has at
  least one such parameter, a non-`void` return type becomes
  `reply.messages`; without one the output is unchanged. An explicit
  `@publish(Message)` still decides the messages.
- A reply names the channel it goes to (#332). The second argument of
  `@reply` is either a runtime expression (`"$message.header#/replyTo"`,
  emitted as `reply.address.location`) or the address of the channel the
  reply goes to (`"orders/replies"`): the emitter then references that
  channel in `reply.channel` and registers the reply messages on it, reusing
  a channel with that address when one exists. Before, every second argument
  was written as `reply.address.location`, so the README's own
  `@reply(OrderConfirmation, "orders/replies")` produced a document that
  failed the AsyncAPI 3.1 schema. A second argument that starts with `$` and
  is not a runtime expression is a compile error, `invalid-reply-address`,
  whose message shows both allowed forms.
- Two texts that nobody wrote are gone from emitted documents (#317). A
  server without a `description` (`@server` or `@reusableServer`) was emitted
  with `description: "Server for <namespace>"`; it now has no `description`.
  A model that `@message` or `@messageId` registers as a message was emitted
  with `summary: "Message <name>"` unless its config had a `description`; it
  now has no `summary` unless you wrote one. The `description` of `@message`
  still becomes the `summary`, and a `@doc` on the model becomes the
  `summary` as well, where the fabricated text used to hide it. This changes
  the emitted document for every spec that showed one of these placeholders.
- Two more texts that nobody wrote are gone from emitted documents (#340,
  #341). A channel address placeholder without a matching `@parameter` was
  emitted with `description: "Channel parameter: <name>"`; it is now listed
  with no fields. A host variable that the `variables` of `@server` or
  `@reusableServer` does not declare was emitted with
  `description: "Server variable: <name>"`; it now has no `description`. A
  server variable configured as a string or a number is now taken as its
  `default` (`variables: #{ port: "1883" }` gives `default: "1883"`);
  before, that value was dropped.
- The TypeSpec family moves to 1.18. The peer range of `@typespec/compiler`
  is `^1.18.0` (was `^1.17.0`), that of the optional `@typespec/openapi3`
  peer is `^1.18.0` (was `^1.17.0`) and that of `@typespec/versioning` is
  `^0.88.0` (was `^0.87.0`), so a project that stays on `@typespec/compiler`
  1.17 no longer satisfies the peer range. `@typespec/http`,
  `@typespec/json-schema` and `@typespec/openapi3` are at `^1.18.0` for
  development, `@typespec/rest` and `@typespec/versioning` at `^0.88.0`, and
  the examples use the same versions. The Import CLI now asks for
  `@typespec/openapi3@^1.18.0` when its schema converter is missing, and the
  README says the same.
- `css-what` is overridden to `^8.1.0` (website build only), the first
  version patched against three selector-parsing advisories; the svgo and
  css-select chain still asks for 7.x.
- The `minimatch` override floor rises from `^11.0.9` to `^11.0.10`
  (GHSA-3924-r96c-gp9w, dev-only ESLint chain), and the `tar` override and
  its 17 audit dismissals are removed: `@typespec/compiler` 1.18 depends on
  `tar` 8 (#320).
- Dependabot updates the `@typespec/*` packages in one grouped pull request,
  so the family is no longer bumped halfway.
- The audit dismissal of the dormant `minimatch` advisory
  (GHSA-g3hv-75wg-m249) moves from the deprecated `auditConfig.ignoreGhsas`
  key, which pnpm 12 flags on every install, to `audit.ignore` in
  `pnpm-workspace.yaml`; the reason stays as a comment next to it.

## [1.4.1] - 2026-12-08

### Added

- Test locks for the reference chain (#325): the property suite asserts that
  every emitted `$ref` resolves (own-property aware) and generates the shapes
  that once produced dangling references: non-object return types, keys named
  like `Object.prototype` members and indexed generics. The Import CLI
  reference's "What is imported" table is locked to the importer's field
  lists.

### Fixed

- An operation whose `@operationId` differs from its declaration name keeps
  every decorator: `@summary`, `@doc`, `@tags`, traits, `@protocol` and
  `@bindings` bindings, `@operationSecurity` requirements, `@externalDocs`
  and `@reply`. Bare operations now receive their `@summary` and `@tags`.
  Operations are found by their TypeSpec type, no longer by name (#312).
- `@security` validates its shape. A config without a `scheme` object reports
  the new error `missing-security-scheme`, which also names fields written
  beside `name` instead of inside `scheme`. A config without `name` reports
  `invalid-security-config` instead of being ignored. The registry now holds
  42 diagnostic codes (25 error + 17 warning) (#310).
- `@operationSecurity` emits a requirement only for schemes that `@security`
  defines. Any other name reports the new error `unknown-security-scheme`
  instead of leaving a dangling `$ref` in the document (#310).
- Import CLI: the `@summary` of an operation whose key needs `@operationId`
  is kept; the importer no longer drops it with a warning.
- An operation return type that is not a declared schema no longer leaves a
  dangling payload `$ref`. Arrays, scalars, records and tuples are emitted as
  an inline payload schema, and the message is keyed by the operation
  (`op send(): Item[]` gives the message `sendItems`; `Item | string` gives
  `Item` and `sendUnionString`). `void` gives a message without a payload
  (#311).

## [1.4.0] - 2026-12-05

### Added

- `@reusableServer` decorator: named server definitions in
  `components.servers`; `@useChannelServer` now resolves names against
  `components.servers` first (the AsyncAPI 3.1 channel-servers target) and
  falls back to root `@server` definitions.
- `@correlationId` accepts an Operation target: the correlation applies to
  every message the operation references; explicit model-level
  configuration wins.
- `@externalDocs` decorator: External Documentation Objects on operations,
  messages, or the document `info.externalDocs` (Namespace target);
  non-absolute URLs warn with `invalid-external-docs-config` and are skipped.
- `@message` raw `payload` passthrough paired with `schemaFormat`, emitted
  as the AsyncAPI 3.1 Multi Format Schema Object wrapper
  (`{schemaFormat, schema}`) instead of an invalid message-level field.
- axe-core accessibility audit (`website/scripts/axe-audit.mjs`): 0
  violations across all 22 built pages (WCAG 2.1 A/AA).
- JSON-LD structured data: FAQPage on `/faq/`, HowTo on the quick-start page.
- Lighthouse CI wiring (`website/lighthouserc.json`, warn-only budgets for
  calibration) and Playwright smoke specs running in CI.
- Generated reference pages (`/reference/decorators`, `/reference/diagnostics`,
  `/reference/emitter-options`) derived from `lib/main.tsp`, `src/lib.ts`,
  and the emitter options interface with a drift test.
- `typespec-asyncapi-import` CLI (#295): generates a TypeSpec starting point from
  a local AsyncAPI 3.1 YAML or JSON file (`imported/main.tsp`, never
  overwriting). It imports service and server metadata, send/receive
  operations, and JSON object message payloads, including YAML anchors and
  aliases and nullable named schemas (`type: [T, "null"]`); schema conversion
  needs the optional peer dependency `@typespec/openapi3`. Every skipped or
  normalized field is reported as a warning with its JSON pointer, and
  unsupported input stops the import without writing a file.

### Fixed

- A custom scalar now takes its JSON type from `@encode` when one applies:
  `@encode(string) scalar Id extends int64` emits `{ type: "string" }`
  instead of `integer`/`int64`, and standard-library scalars keep their
  name-based mapping. Derived custom scalars resolve through their base
  scalar instead of falling back to `string`. A property-level `@encode`
  that changes the wire type (`@encode(string) count: int32`) emits the
  encoded type inline instead of a `$ref` to the unencoded schema, on a
  scalar property and on a `Scalar | null` property alike.
- A model with an indexer keeps it in the emitted schema: `model Node {
...Record<Node> }` emits `additionalProperties: { $ref: ... Node }`
  instead of silently dropping the indexer, and an indexed base model is
  referenced through `allOf` instead of being flattened. Instantiations of
  your own indexed generics (`StringMap<int32>`) declare under their
  argument-derived names like other instantiations, so a message returned
  from such a type has a resolvable payload; stdlib `Record<T>` stays
  inline.
- A model property named like an `Object.prototype` member (`constructor`,
  `toString`, ...) is emitted in `properties` and `required` instead of being
  silently dropped.
- Channels, messages, operations, servers, server variables and schemas keep
  names like `constructor` or `toString`. The emitter looked such names up on
  plain objects and found an inherited member instead, so a channel addressed
  `valueOf` vanished behind a false `conflicting-channel-address` error and a
  model named `toString` raised a false `duplicate-schema-name` warning.
- Every `@reusableServer` definition on a namespace is kept. A second one used
  to overwrite the first, so `components.servers` held only the last.

### Changed

- The dev-only ESLint `minimatch` chain is overridden to 11.0.9 (dual-mode
  CJS), clearing Dependabot alert 126 (GHSA-g3hv-75wg-m249). spectral-core's
  pinned 3.x copy sits below the advisory range (`>= 7.0.0`) and stays put.

## [1.3.0] - 2026-11-21

> **npm note:** 1.2.0 was tagged and released on GitHub, but its npm publish
> failed — the npm trusted-publisher registration was not yet in place — so
> the registry never saw it. This is the first release on npm since 1.1.0 and
> includes every 1.2.0 change.

### Added

- **CI failure alerting** — `.github/workflows/ci-alert.yml` opens or comments
  on a single `ci-alert`-labeled tracking issue whenever CI on master fails
  or a Release run fails, and closes the issue automatically once CI on
  master is green again. This closes the daemon-push blind spot that let
  master CI stay red for two weeks unnoticed (2026-11-04 to 2026-11-18).
- Property-test generators for the 1.2.0 channel-ID and variant-expansion
  behaviors, plus two new invariants: the channel key is always exactly
  `id ?? address` with agreeing refs (RFC 6901 token escaping included), and
  a discriminated base return expands to one message per derived variant.
- E2E coverage for `@channel(address, id)` combined with `split-schemas`
  output (id-keyed channels, operation pairing at a shared ID, distinct IDs
  at one address, external schema ref rewriting, YAML flavor).

### Changed

- **Releases publish to npm via trusted publishing (GitHub OIDC, #298)** —
  the release workflow exchanges a GitHub Actions OIDC token for npm
  credentials and publishes with provenance, dropping the long-lived
  `NPM_TOKEN` secret entirely. It runs as three least-privilege jobs (verify,
  publish, GitHub release), and the tarball that passed the gate is the
  tarball that publishes.
- Dependabot ignores `minimatch` (the documented ESM-only advisory
  dismissal) so update runs stop failing daily on an unfixable bump.

## [1.2.0] - 2026-11-19

### Added

- **`@channel(address, id?)` — channel identifiers separate from addresses
  (#291)** — a channel key no longer has to be its address. Distinct IDs
  describe separate connections at the same address (for example two WebSocket
  channels at `/v1/realtime` with different handshake bindings); reusing an ID
  pairs send and receive operations at one address. Omitting the ID keeps the
  address as the channel key, so existing specs are unaffected. Two new error
  diagnostics guard it: `invalid-channel-id` (empty ID) and
  `conflicting-channel-address` (one ID used for two different addresses).

- **A live playground that runs the real compiler in the browser** — the
  landing page can now compile TypeSpec to AsyncAPI without a server. The
  engine is the published `@typespec/compiler` plus this emitter, bundled as a
  lazy-loaded ES module (~310 KB gzipped) and driven through an in-memory
  `CompilerHost`, so the virtual file system holds the TypeSpec stdlib, the
  emitter's `lib/main.tsp`, and your spec. Edit the source and the AsyncAPI
  document re-emits in ~20 ms; diagnostics surface inline. The bundle is
  generated by `website/scripts/build-playground.mjs` and never committed.

- **The landing hero now shows both halves of the transformation** — TypeSpec
  input and the real emitted AsyncAPI output sit side by side above the fold,
  with the `tsp compile .` step between them. The previous hero showed input
  only, duplicating a showcase section lower down; that section is gone.

- **`LockupHorizontal.astro`** — the 352 × 54 lockup is now a generated Astro
  component, so the horizontal identity the README has used since the last
  release also renders on the site. Its SVG ids carry the layout slug, so both
  lockups can share a page without colliding.

- **A horizontal lockup, and the README now uses it** — the identity ships in
  two orientations from one geometry: a 352 × 54 one-row lockup for the README
  (one text line instead of a 151 px block, so the project title stays near the
  fold) and the 126 × 112 stacked lockup for square-ish slots such as the
  landing-page hero. Both are the same atoms driven by two slot tables, so the
  orientations cannot drift apart.

- **Project identity and a generated brand pipeline** — the site and README now
  carry a TypeSpec "emits" AsyncAPI lockup (compact mark in the header and
  footer, full lockup on the landing page, theme-aware hero on GitHub, mark on
  every Open Graph card). All eight artifacts come from one geometry definition
  in `scripts/generate-brand-assets.ts`, and `pnpm run brand:check` (part of
  `pnpm run verify`) fails when a committed artifact drifts. See
  `assets/brand/README.md` and `docs/adr/0002-brand-identity-and-asset-pipeline.md`.

- **`pnpm run brand:generate` / `pnpm run brand:check`** and
  `website/scripts/render-brand-png.mjs`, which rasterises the Open Graph logo
  with a pinned `sharp` instead of an uncommitted one-off.

### Changed

- **Operations returning a discriminated base model now emit one message per
  derived variant (#289)** — previously only the base model itself became the
  message, so subscribers never saw the concrete event types. Message
  discovery now walks the discriminator's derived variants and emits each as
  its own message. This changes the emitted document for affected specs:
  channels gain the derived messages, and operations reference all of them.

- **`assets/brand/lockup-{dark,light}.svg` renamed to
  `lockup-stacked-{dark,light}.svg`** — with two orientations the unqualified
  name could not say which one it meant. The old paths are 404s; the README now
  points at `lockup-horizontal-{dark,light}.svg`.

### Fixed

- **User models were dropped when a stdlib type shared their name (#286)** — a
  model named `Response` disappeared from the document whenever
  `@typespec/http` was imported, because stdlib filtering matched by name.
  The emitter now skips stdlib types by namespace identity instead of by
  name, so user-defined models win.

- **Stdlib instantiations such as `HttpPart<...>` triggered
  `duplicate-schema-name` warnings (#287)** — the stdlib check only looked at
  the type's own namespace, missing types nested through instantiations. The
  walk now crosses namespaces and recognizes the whole stdlib closure.

- **A property typed as a union variant lost its literal value (#288)** —
  variants were unwrapped to their base type, so `"queued" | "done"` emitted
  as plain `string`. The literal value is now preserved as a `const` schema,
  matching the declared contract.

- **Templated channel addresses produced invalid `$ref` URIs (#290)** —
  `{orderId}`-style addresses contain characters RFC 3986 forbids in a
  fragment, so emitted references never resolved. `$ref` fragments are now
  URI-encoded after RFC 6901 JSON-Pointer escaping.

- **The compact mark's arrow rendered without its shaft** — a default
  (`objectBoundingBox`) gradient on a zero-height horizontal line paints
  nothing, so only the arrowhead was visible. The arrow now uses a
  `userSpaceOnUse` gradient spanning the shaft.

- **Duplicate SVG gradient ids on every page** — the header and footer both
  rendered the mark with the same `id`, so the shipped HTML violated id
  uniqueness. Component ids are now per-instance, and the decorative copies are
  `aria-hidden` instead of double-labelling the site name.

- **`docs/**/*.html` was never excluded from treefmt** — treefmt's matcher needs
  a separator after the prefix, so the pattern covered `docs/sub/x.html` but not
  `docs/x.html`; the logo gallery was being reformatted on every `nix fmt` run.
  Both patterns are now listed, `docs/planning/**` and `docs/analysis/**` joined
  the point-in-time exclusions, and `AGENTS.md` documents that `nix fmt` always
  rewrites (only `nix build .#checks.x86_64-linux.format` checks).

- **Manifests disagreed with the lockfile, breaking `pnpm install
--frozen-lockfile`** — eight specifiers (including `typescript: 7.0.2` in both
  roots, the exact pin `AGENTS.md` forbids for the website) had been rewritten
  without regenerating `pnpm-lock.yaml`. Manifests were restored to the locked
  versions, so CI installs what is actually tested again.

## [1.1.0] - 2026-10-03

### Fixed

- **Bare REST operations no longer leak into the AsyncAPI document when
  `@typespec/http` is loaded alongside this emitter** (#252) — `@typespec/http`
  routes every operation under a `@service` namespace as a REST endpoint
  (verb-less operations default to GET), and those bare REST operations
  previously entered the AsyncAPI document alongside the event operations.
  Operation discovery now classifies ownership by http's resolved route table
  (`src/builders/http-route-facts.ts`, applied in `discoverBareOps`) and keeps
  routed operations out.

### Added

- **Route-table ownership for mixed `@typespec/http` programs** — operation
  ownership is now decided by `@typespec/http`'s resolved routing table
  (guarded dynamic access; `@typespec/http` remains an optional runtime
  concern) instead of namespace-geometry inference. When the route table is
  unreadable, the previous containment heuristic still applies as a fallback.
  Bare operations that http routes are excluded from the AsyncAPI document and
  bare operations outside any service stay; event operations are unaffected.

- **`bare-op-assumed-rest` warning diagnostic** — every excluded bare
  operation is now signaled (no silent vanishing): the message cites the
  exact route (`GET /api/v1`) when the route table is readable, and the
  containing `@service` namespace when falling back to containment.
  Suppressible via `#suppress "@lars-artmann/typespec-asyncapi/bare-op-assumed-rest" "reason"`.

- **`bare-op-inference-deprecated` warning diagnostic** — emitted (once per
  program) when the containment fallback is used in a mixed program, because
  heuristic ownership is deprecated and will be removed in 2.0. Explicit
  ownership (route table, or `@publish`/`@subscribe`/`@channel` decoration)
  is unaffected.

- **Exact `event-op-in-service-namespace` evidence + dedup** — the conflict
  warning now fires only when `@typespec/http` actually routes the event
  operation and cites the concrete route (`GET /api/v1`); when several event
  operations share a namespace, one warning names the first and reports
  `N more operation(s) in this namespace are also affected.`

- **Deep bare-operation discovery** — bare operations in arbitrarily nested
  namespaces (e.g. `A.B.C`) are now discovered; previously only the global
  namespace and its direct children were scanned.

- **`event-op-in-service-namespace` warning diagnostic** (#252) — emitted by a
  library `$onValidate` hook (exported via `src/tsp-index.ts` from
  `src/builders/cross-emitter-validation.ts`) that runs during program
  validation, before emitters, so the warning surfaces even when
  `@typespec/http`'s duplicate-operation errors make emitters skip output
  entirely. Event operations living inside a `@service` namespace leak into
  OpenAPI output as phantom GET endpoints and collide as duplicate routes;
  the warning points at each offending operation.

- **`examples/mixed-rest-events/`** — runnable example combining this emitter
  with `@typespec/http`/`@typespec/openapi3` in one program, and
  `test/integration/mixed-http-emitters.test.ts` locking the behavior,
  including a verbatim reproduction of the issue's spec.

- **Property-based ownership invariants** — `test/property/mixed-ownership-properties.test.ts`
  compiles random mixed specs (seed-pinned, `FC_SEED` to reproduce) and locks
  the full ownership oracle: channels equal decorated events plus unclaimed
  bare ops, every exclusion is signaled, and the conflict warning dedupes per
  namespace.

## [1.0.0] - 2026-09-30

First stable release. The public API surface is now frozen under semantic versioning: the 30 decorator signatures declared in `lib/main.tsp`, the `EmitterOptions` model, the emitted AsyncAPI 3.1 document contract (byte-locked by golden files), and the `@lars-artmann/typespec-asyncapi/shared` subpath export. Breaking changes to any of these will only land in a new major version.

This is a direct promotion of `0.3.0-beta.1`, which has been live on npm `latest` since 2026-08-21 (tag `v0.3.0-beta.1`, published with provenance attestation and verified from a clean registry install: fresh project, spec compiles, emits an AsyncAPI 3.1-valid document; tarball contains only `dist/`, `lib/main.tsp`, README, LICENSE, CHANGELOG). No code changes since. The historical `beta` dist-tag still points at `0.2.1-beta` and `alpha` at `0.0.1-alpha.2`.

### Fixed

- **`@protocol` on a Model now routes to the model's message bindings** — the
  decorator accepts `Operation | Model` targets, but a Model target was
  silently dropped: `attachChannelBindings` looked the name up in the channel
  and operation maps (both miss for models). The `binding:` passthrough now
  becomes the message binding (with `bindingVersion` auto-injected, same
  merge semantics as `@bindings` — explicit fields win per protocol key), and
  config that cannot attach to a message emits the new
  `protocol-model-fields-unplaced` warning instead of disappearing:
  channel/operation-only fields (e.g. kafka `partitions`), binding fields for
  protocols without message bindings (e.g. ws), and bindings for models not
  referenced by any operation (messageId `no-message`). Locked by
  `test/domain/protocol-model-bindings.test.ts` (5 AJV-validated tests).

- **`unknown` and `null` no longer emit `type: "string"` schemas** — the intrinsic mapping's fallback branch over-narrowed both: `prop: unknown` (and `Record<unknown>` values) emitted `{ type: "string" }` even though `unknown` accepts any value, and `T | null` unions emitted a duplicated `{ type: "string" }` variant that could never validate `null`. Now `unknown`/`void`/`never` emit the unconstrained schema `{}` and `null` emits `{ type: "null" }`, so `string | null` correctly composes `anyOf: [{ type: "string" }, { type: "null" }]`. Locked by `test/compliance/type-mapping-completeness.test.ts` (intrinsic types) and `test/external/external-specs.test.ts`.

- **Constraint metadata no longer leaks across usages of the same type** — the asset-emitter interns one shared schema value per declaration (intrinsics included), and the emitter applied `@doc`/constraints to that shared object in place. A doc on any `unknown`-typed property (e.g. the stdlib's `OperationExample.returnType`, "Example response body.") contaminated every other `unknown` in the document. Property schemas are now cloned before constraints are applied.

- **Template instantiations no longer emit dangling `$ref` pointers** — `Page<User>` in a property, array, union variant, or operation return type previously emitted an unresolvable `$ref: "#/components/schemas/Page"` (the generic template declaration is never a schema). Speakable instantiations are now declared under stable argument-derived names mirroring the asset-emitter's `declarationName`: `Page<User>` → `PageUser`, `Box<int32>` → `BoxInt32`, `Page<Page<User>>` → `PagePageUser`. Unspeakable instantiations (`Box<{ ... }>`, literal/union arguments) are inlined. `Record<K, V>` instantiations inline as `{ type: "object", additionalProperties }` (no junk `RecordStringUser` declarations). `model X extends Base<{ ... }>` with an unspeakable base now composes via an inline `allOf` schema instead of a dangling `$ref` to the template declaration. Operation returns are now emitted, so `op list(): Page<User>` registers message `PageUser` with `payload: { $ref: "#/components/schemas/PageUser" }`. A named model colliding with an instantiation name (e.g. `model PageUser` + `Page<User>`) emits the new `duplicate-schema-name` warning (last declaration wins). Locked by `test/compliance/template-instantiations.test.ts` (8 tests, all validated against the official AsyncAPI 3.1 JSON Schema).

- **`@protocol` config fields now emitted at spec-correct placements** — `partitions`/`replicationFactor` (kafka channel binding, as `partitions`/`replicas`), `consumerGroup` (kafka operation binding `groupId`, emitted as a schema `{ type: "string", const: ... }` per AsyncAPI 3.1), `qos`/`retain` (mqtt operation binding), and `headers`/`queryParams` (ws channel binding, as `headers`/`query`) were previously stored but never emitted. The emitter no longer fabricates default values (partitions=1, consumerGroup="default", sasl credentials) that users never wrote, no longer emits version-only binding shells, and no longer emits bindings at placements the protocol does not define (mqtt/http channel bindings). Raw `binding:` passthrough and unknown top-level config keys route to the operation binding when the protocol has no channel binding (e.g. HTTP). `mqtt5` now normalizes to the `mqtt` binding key.

### Added

- **Golden-file locks for named unions, template instantiations, and protocol bindings** — `test/golden/lock-fixtures.test.ts` byte-locks three outputs that previously had no golden: `oneOf` over all-Model union variants (`TextContent | ImageContent`), argument-derived instantiation declarations (`Page<User>` → `PageUser` with `$ref` chain), and `@protocol`-derived channel/operation bindings across kafka (partitions/replicas), http (operation `method` passthrough), and ws (channel `query`). Complements the existing `server-security` golden.

- **`examples/schema-extensions` (14th example)** — runnable showcase for `@jsonSchemaExtension` (pattern/minimum/multipleOf/examples/additionalProperties on models and properties), `@encodedName` (wire-format key `Payment-Id`), and `@extension` at the document root, operation, and message levels. Exercised by `pnpm run check-examples`.

- **`@extension("x-...", value)` decorator (30th) — AsyncAPI spec extensions** — namespaces extend the document root, operations extend the operation object, models extend the message object. Mirrors `@typespec/openapi` syntax; keys must start with `x-` (else `invalid-extension-key` warning); repeatable with merge semantics. The AsyncAPI 3.1 schema ignores `x-` keys, so extended documents still validate. 5 AJV-validated compliance tests.

- **`@encodedName` wire-format property renaming** — the core TypeSpec decorator `@encodedName("application/json", "wireName")` now drives `properties` keys, `required` entries, and `discriminator` values in emitted schemas. MIME-subtype resolution (e.g. `application/merge-patch+json`) is handled by the compiler's `resolveEncodedName`. 5 AJV-validated compliance tests.

- **`@jsonSchemaExtension(key, value)` decorator (29th)** — attaches arbitrary JSON Schema keywords (`x-` extensions, `multipleOf`, vendor keywords) to Model, ModelProperty, Union, Enum, and Scalar schemas. Repeatable with merge semantics (outermost same-key application wins); applied inline and as `$ref` siblings; object/array values via `#{}`/`#[]` literals. Invalid keys (empty, spaces) emit `invalid-json-schema-extension-key` and are skipped. 7 compliance tests, all AJV-validated.

- **Thirteen runnable examples with a CI example gate** — five new examples (`streetlights-mqtt`, `kafka-orders` with Kafka binding placements + scramSha512 security, `websocket-chat` with headers/correlation/reply, `reusable-components` showcasing all `components.*` slots, `split-schemas` multi-file output) join the eight existing ones as pnpm workspace projects. `pnpm run check-examples` compiles every example with zero diagnostics and validates each emitted document against the official AsyncAPI 3.1.0 JSON Schema; CI enforces it on every push.

- **`asyncapi-id` emitter option** — sets the AsyncAPI 3.1 root `id` identifier (typically a URN) from tspconfig.yaml; omitted when unset.

### Changed

- **Test suite: remaining hardcoded binding-version strings replaced with `LATEST_BINDING_VERSIONS`** — the ~34 leftover fixture/assertion sites across 9 files (compliance reusable-components and protocol-bindings, integration new-protocol-bindings / multi-namespace-isolation / reusable-components-negative, golden reusable-components, e2e realworld-ecommerce and multi-protocol-comprehensive, unit binding-placement and binding-field-validation) now derive versions from the generated registry, eliminating version-string drift. Deliberate older-than-latest passthrough fixtures (e.g. kafka `0.4.0` explicit-version preservation tests) are kept as literals on purpose.

- **`decorator-functionality.test.ts` now asserts decorator OUTPUT, not just presence** — the multi-`@protocol` test locks amqp channel-binding passthrough (exchange/routingKey/deliveryMode + bindingVersion) and mqtt operation-binding passthrough (topic/qos/retain) with placement routing; the JWT and OAuth2 `@security` tests assert `components.securitySchemes` shape (bearerFormat, per-flow `tokenUrl`/`authorizationUrl`, normalized `availableScopes`) plus the `@operationSecurity` `$ref` on the operation.

- **`protocol-binding-integration.test.ts` headline tests deliver their promise** — the Kafka/WebSocket/HTTP "with bindings" tests now configure `@protocol` on their fixtures and assert the emitted binding objects (spec-correct placements, registry-sourced `bindingVersion`) instead of only checking server/channel presence.

- **Property suite P2/P5 now assert what their names claim** — P2 verifies the exact emitted constraint values and their ordering (minimum/maximum, minLength/maxLength, and — previously generated but never rendered — minItems/maxItems on array fields); P5 verifies the split-schemas rewrite itself: no unrewritten `#/components/schemas/*` refs in the main document, every `schemas/<Name>` ref resolves to an emitted file, and every ref inside a split file resolves within it. Generators now produce model→model `$ref` graphs and array fields, so P1/P3/P5/P6 exercise multi-model documents.

- **Editor tsserver scoping for `test/`** — new `test/tsconfig.json` (extends `tsconfig.test.json`) stops editors from inferring a default project for test files (the source of ~1,400 stale `Cannot find name 'describe'` diagnostics; `one-var` was already off in `.oxlintrc.json`). Removed the unused `test/utils/cli-test-helpers.ts` (its only consumer, the fake-CLI test, was deleted in the previous cleanup).

- **Test suite typechecked and hardened** — new `tsconfig.test.json` + `pnpm run typecheck:test` (now a `verify` gate stage) took the test suite from never-typechecked to 0 errors, surfacing real bugs: a fake `validateAsyncAPIObjectComprehensive` validator (checked only `asyncapi`+`info` presence) replaced by real AJV via `validateAsyncAPIDocument()`; a no-op severity filter in `studio-compatibility.test.ts` (spectral's `DiagnosticSeverity` is a numeric enum — `=== "error"` never matched); spec-invalid kafka/ws binding fixtures repaired to placement-correct shapes. `protocol-binding-integration.test.ts` now zero-error-diagnostics + whole-document-AJV-validates every spec; `external-specs.test.ts` bare `not.toBeNull()` checks replaced with structural assertions (inheritance `allOf` chains, enum values, union `oneOf` refs, defaults, `Record` mappings); `server.test.ts` protocol coverage derived from `PROTOCOL_LIST` (all 22) plus alias-normalization cases; conflict diagnostics (`conflicting-default-content-type`, `conflicting-api-version`) locked by tests; dead `modelsPerChannel` benchmark option removed.

- **WebSocket/MQTT suite rewritten with real assertions** — `test/domain/protocol-websocket-mqtt.test.ts`: 1515 lines / 50 fake tests (every assertion was only `asyncapi === "3.1.0"`) → 14 real tests locking `websocket`/`wss`/`mqtt5` normalization, exact auto-injected bindingVersions (ws 0.1.0, mqtt 0.2.0), mqtt `qos`/`retain`/`clientId`/`cleanSession`/`keepAlive`, and the ws-channel-only vs mqtt-server/operation/message placement matrix, including the misplacement warning (−1272 lines). (`fded21d`)
- **Security suites consolidated to spec-exact checks** — five fantasy suites (3208 lines, 81 tests: HOBA/VAPID/AWS-SigV4/MAC/risk-based-auth bearer clones) → 13 AJV-validated tests in `test/domain/security-schemes.test.ts` asserting `in`/`name`/`scheme`/`bearerFormat`/`availableScopes` maps across all four OAuth2 flows, `openIdConnectUrl`, SASL types, X509, and `@operationSecurity` `$ref` pointers. Also corrected the AGENTS.md claim about `apiKey` locations (AsyncAPI 3.1 `apiKey` allows `in: user|password` only; header/query/cookie is `httpApiKey`). (`c816637`)
- **fast-check property suite** — 6 invariants × 20 seeded runs over randomly generated specs: AJV always passes, consistent constraints, `~1`/`~0`-aware `$ref` resolution, type/const shape, split-schemas graph validity, byte-identical determinism. `FC_SEED` env reproduces counterexamples exactly. (`b2c2a5c`)
- **asset-emitter containment enforced** — ESLint `no-restricted-imports` bans `@typespec/asset-emitter` in all of `src/` except the three-file schema seam (`schema-generator.ts`, `schema-emitter.ts`, `extract-value.ts`); the 11 document builders are compiler-only by construction. (`8669e9b`)

## [0.2.1-beta] - 2026-08-21

### Added

- **Named-union metadata as public contract** — Named unions now emit `@doc`/`@summary` as `description`/`title`, consistent with enums/scalars via the shared `declareSchema` path. Locked in by the "named union metadata propagation" compliance suite in `test/compliance/polymorphism.test.ts` (2 tests). Previously silently dropped; no test pinned the old behavior. (`7f6c9b1`, `2e2ef0b`)
- **`scripts/regenerate-golden.ts`** — one-command golden-file regeneration for all golden fixtures; documented in AGENTS.md gotchas. (`7f6c9b1`)
- **`test/unit/extract-nested-config.test.ts`** (9 tests) — closes the coverage-gate gap on `extract-nested-config.ts` (63.6% → gate-passing). (`b6da64c`)
- **Benchmark time budget** — `test/benchmark/performance.test.ts` now fails on compile-time regressions (15s/30s tiers) instead of running unbounded. (`b6da64c`)
- **Split-schemas regression tests** — 2 tests locking that `split-schemas` keeps `components.tags`/`operationTraits`/`bindings` when extracting schemas. (`7f6c9b1`)
- **Review artifacts** — `docs/reviews/2026-08-14_full-code-review.html`, `docs/planning/2026-08-14_21-20_POST-REVIEW-PARETO-PLAN.html`, rewritten `TODO_LIST.md` (33 ranked items). (`2e2ef0b`)
- **`normalizeTagItem` empty-string rejection** — `normalizeTagItem("")` and `normalizeTagItem(#{ name: "" })` now return `null` (producing `invalid-tags-config` diagnostic) instead of silently emitting `{ name: "" }` in AsyncAPI output. 2 negative tests.
- **Golden file for channel binding output** — `test/golden/channel-bindings.test.ts` + `channel-bindings.expected.yaml` — locks the output format for `@useChannelBinding` `$ref` chains and `components.channelBindings` population.
- **Golden file for polymorphism output** — `test/golden/polymorphism.test.ts` + `polymorphism.expected.yaml` — locks `allOf` inheritance, `discriminator`, and `oneOf` union output format.
- **`@useChannelBinding` JSDoc documentation** — Decorator now has inline documentation for IDE tooltip display. — New decorator (`target: Operation, name: valueof string`) applies a reusable binding to an operation's channel, populating `components.channelBindings` and setting `channel.bindings` to a `$ref`. Designed for the AsyncAPI 3.1 `components.channelBindings` map. 3 tests (basic population, undefined reference safety, multiple channels).
- **Richer trait field extraction** — `@operationTrait` now extracts `security`, `tags`, and `bindings` (in addition to existing string fields). `@messageTrait` now extracts `summary`, `tags`, `bindings`, `headers`, and `correlationId`. All fields use the existing `extraPicker` pattern via `pickDefined()`. 4 tests.
- **`@parameter` location validation** — New diagnostic code `invalid-parameter-location` (warning) when `location` doesn't follow the `$message.{header|payload}#/...` runtime-expression pattern. `$parameter` refactored from `namedConfigDecorator` to a standalone function to add validation without exceeding max-params. 2 tests (valid expression accepted, malformed warned).
- **`@tags` rich tag objects** — `@tags` now accepts mixed arrays of strings and tag objects (`#{ name, description?, externalDocs? }`). The decorator declaration broadened from `valueof string[]` to `valueof (string | Record<unknown>)[]`. `storeTags` refactored to merge `Tag[]` by name instead of deduplicating string arrays. 3 tests (tag with description, tag with externalDocs, mixed array).
- **Diagnostic codes increased to 25** (19 error + 6 warning) — added `invalid-parameter-location` for `@parameter` runtime-expression validation.
- **Decorator count increased to 26** — `@useChannelBinding` joins the 25 existing decorators declared in `lib/main.tsp`.
- **`info.tags` population** — All unique tags from `@tags` decorator state are now collected into `info.tags` as a `Tag[]` array (deduplicated by name). Root-level document `tags` removed from `DocumentBody` — AsyncAPI 3.1 schema does NOT allow tags at the root level (only on `info`, `components`, channels, operations, messages, servers, and traits). 3 tests.
- **`@discriminator` auto-required enforcement** — The discriminator property name is now automatically added to the `required` array when `@discriminator` is present, per AsyncAPI 3.1 spec: "the property name MUST be in the required property list." Uses `??=` pattern to initialize `required` if needed. 2 tests (required already present, optional property auto-added).
- **Channel and server tags** — `@tags` on operations now propagates to channels via new `channelTags` context map. `@tags` on namespaces propagates to servers. Both follow the existing `channelDocs`/`channelSummaries` plumbing pattern. 2 tests.
- **`MessageObject.examples` population** — `@example` on `@message`-decorated models now populates the message-level `examples` field as `{ payload: serializedValue }[]`, in addition to the existing schema-level `examples`. Uses `serializeValueAsJson()` for correct serialization. 1 test.
- **`Tag.externalDocs` field** — Added `externalDocs?: ExternalDocumentationObject` to the `Tag` interface per AsyncAPI 3.1 spec. Ready for future `@tags` decorator enrichment.
- **Message `title` normalization** — Both message population paths (`mergeExplicitMessages` and `registerMessage`) now consistently set `title: msgData?.title ?? messageName`. Previously `registerMessage` only set `title` conditionally. 1 test for auto-registered messages.
- **Build fix: tsx → bun for .ts scripts** — `tsx` requires a real Node.js runtime but this system has Bun masquerading as `node`. Changed `package.json` scripts to use `bun run scripts/*.ts` (handles TypeScript natively) while keeping `pnpm exec tsc` for compilation.
- **Golden file test for reusable components** — `test/golden/reusable-components.test.ts` (3 tests) + `reusable-components.expected.yaml` — locks the output format for operationTraits, messageTraits, correlationIds, operationBindings, and tags.
- **`@useBinding` on Namespace with no servers** — Verified no crash when `@useBinding` targets a namespace with no servers; `components.serverBindings` still populated. 1 test.
- **Channel propagation verified for all discovery paths** — Confirmed `discoverDecoratedOps` iterates ALL `state.channels` entries, covering both `@publish`/`@subscribe` and channel-only operations. 2 tests for channel-only and bare operations.
- **Reusable AsyncAPI 3.1 components (`components.*`)** — 9 new decorators for reusable component definitions and references: `@operationTrait`, `@messageTrait`, `@useOperationTrait`, `@useMessageTrait`, `@parameter`, `@reusableCorrelationId`, `@useCorrelationId`, `@reusableBinding`, `@useBinding`. Populates `components.operationTraits`, `components.messageTraits`, `components.parameters`, `components.correlationIds`, `components.operationBindings`, `components.messageBindings`, and `components.serverBindings`. Inline approaches (e.g. `@correlationId` on a model) continue to work unchanged. New `src/builders/components-builder.ts` (`buildReusableComponents` + `applyReusableRefs`) and `src/use-decorators.ts` (`makeUseDecorator` factory). 14 compliance tests + 11 negative tests, all AJV-validated against the official AsyncAPI 3.1 JSON Schema.
- **`components.tags` population** — `@tags` decorator state is now collected into a reusable `components.tags` map (deduplicated by name) via new `src/builders/tag-builder.ts`. 6 compliance tests.
- **Parameter `enum`/`default`/`examples` extraction** — `@parameter` now extracts these fields in addition to `description`/`location`. `schema` is intentionally NOT supported (AsyncAPI 3.1 `parameter.json` has `additionalProperties: false`). `ParameterConfigData extends ParameterObject` eliminates field duplication.
- **Server bindings via `@useBinding` on Namespace** — `@useBinding` target broadened from `Operation | Model` to `Operation | Model | Namespace`. A Namespace target applies the binding `$ref` to all servers defined on that namespace, populating `components.serverBindings`.
- **Bun → pnpm migration** — Package management and script running migrated from Bun to pnpm. `tsx` added for `.ts` script execution. `pnpm-lock.yaml` replaces `bun.lock`. `pnpm run verify` runs the full gate (`build + lint + test + coverage:gate + duplicate`). `bun test --coverage` is retained as the sole Bun dependency — the TypeSpec compiler loads the emitter from `dist/` via a virtual filesystem that only Bun's native runtime-level coverage can instrument (vitest V8, istanbul, and c8 all fail to see these files).
- **Strict lint configuration** — ESLint upgraded from `recommended` to `strict` + `strictTypeChecked` (typescript-eslint); all `warn` rules promoted to `error`; added `no-misused-promises` and `require-await`. tsconfig `noUncheckedIndexedAccess: true` enabled (array/record accesses now return `T | undefined`). oxlint complexity thresholds ratcheted down (max-lines 500→400, max-lines-per-function 350→200, max-statements 150→80, complexity 100→50) and `eqeqeq` enforced. Pre-commit `--max-warnings` ratcheted from 105 to 0.
- **Diagnostic codes increased to 24** (19 error + 5 warning) — added `invalid-trait-config` and `invalid-parameter-config` for reusable-component validation. All compile-time validated via `$lib.reportDiagnostic()` with `keyof typeof $lib.diagnostics`.
- **Decorator count increased to 25** — the 9 reusable-component decorators join the 16 existing emitter decorators declared in `lib/main.tsp`.
- **Table-driven constraint mapping** — Replaced 10 structurally identical `if (val !== undefined) schema.xxx = val` blocks in `applyConstraints()` with a single `CONSTRAINT_TABLE` array + loop. Adding a new validation constraint now requires one table entry instead of a 4-line if-block. Also eliminated the last duplication clone source.
- **`encodeAs` parameter wired** — `serializeValueAsJson()` now receives `@encode` data via `resolveEncode()` helper in both `applyMetadata` (examples) and `applyConstraints` (defaults). Ensures correct serialization for `@encode`-decorated types. 3 smoke tests.
- **Operation `summary` from `@summary`** — `getSummary()` on operation types now maps to the operation's `summary` field (previously only `description` was set from `@doc`). 1 test.
- **Channel `summary` from `@summary`** — `@summary` on channel-decorated operations now populates the channel's `summary` field via a new `channelSummaries` context map. 1 test.
- **Message `title` from `@message` decorator** — The `@message(#{title: "..."})` decorator's `title` value now populates the message's `title` field (in addition to `name`). 2 tests.
- **Complex default value tests** — `@default` now tested with array (`#["a", "b"]`), enum member (`Status.Active`), and object (`#{ key: "val" }`) defaults. 3 tests.
- **`pnpm run verify` alias** — Single command runs `build + lint + test + coverage:gate + duplicate` in sequence. Prevents the duplication-gate-was-red problem.
- **@encode serialization smoke tests** — 3 tests verifying `@encode(string)` on numeric types doesn't break example/default serialization.
- **Duplication gate restored to 0 clones** — Fixed 6 jscpd clones: 5 in `constraint-mapper.ts` (function signature duplication from `apply*` helpers — eliminated by consolidating into `applyMetadata`/`applyConstraints` with table-driven validation), 1 in `binding-field-validator.ts` (`.filter()` pattern — replaced with `for...of` + `continue`).
- **Default value (`=` syntax) → `default` mapping** — TypeSpec core `=` syntax (`prop: Type = value`) now maps to JSON Schema `default` keyword via `applyDefault()` in `constraint-mapper.ts`. Uses `serializeValueAsJson()` for correct serialization. Applied as an annotation keyword (before the `$ref` skip), so it appears as a `$ref` sibling. 5 tests.
- **`scalarDeclaration` metadata support** — `@summary`, `#deprecated`, `@doc`, `@example` now correctly applied to user-defined scalar declarations (`scalar UserId extends int32`). Extracted `declareSchema()` helper to eliminate duplication between `scalarDeclaration` and `enumDeclaration`. 2 tests.
- **`@visibility` edge-case tests** — `Lifecycle.Delete` and `Lifecycle.Query` confirmed silently ignored (no JSON Schema equivalent). `@visibility(Lifecycle.Create, Lifecycle.Update)` confirmed maps to `writeOnly`. 3 tests.
- **Duplication baseline restored to 0 clones** — Fixed 3 jscpd clones introduced by allOf/oneOf/discriminator work: extracted `composeUnionVariants()` helper (union ↔ typeToSchema duplication), refactored `union()` to use `refOrFallback()` (variant mapping duplication), used `.filter()` pattern in binding-field-validator and generate-binding-specs (bindingVersion skip duplication).
- **`allOf` for model inheritance** — `model Derived extends Base` now emits `allOf: [{ $ref: "#/components/schemas/Base" }]` instead of flattening base properties into the derived model. Each model only has its own `properties` and `required` fields. Multi-level chains produce linked `allOf` refs (A → B → C). Enables proper polymorphic inheritance patterns.
- **`@discriminator` → `discriminator` mapping** — `getDiscriminator()` from TypeSpec compiler mapped to JSON Schema `discriminator` keyword on models. Full polymorphic pattern supported: `@discriminator("kind")` on base model + `allOf` on subtypes with discriminator value override (`kind: "dog"` → `{ const: "dog" }`).
- **`oneOf` for model-variant unions** — Unions where all variants are Model types now emit `oneOf` instead of `anyOf` (exclusive composition, matching TypeSpec's exclusive union semantics). Mixed-type unions (`string | int32`) and string-literal unions retain `anyOf` and `enum` respectively. Named model variants now emit proper `$ref` pointers (was a pre-existing bug emitting empty `{}` objects).
- **`not` keyword** — Added `not?: JsonSchema` to the `JsonSchema` interface for JSON Schema negation support.
- **Polymorphism compliance tests** (`test/compliance/polymorphism.test.ts`, 13 tests) — allOf inheritance (empty body, property override, metadata, 4-level chain), discriminator models (basic, full polymorphic pattern, absence verification), oneOf unions (inline, named, mixed stays anyOf, string-literal stays enum, 3-model), `not` type availability. All AJV-validated.
- **Schema reference resolver extracted** (`src/schema-ref.ts`, 43 lines) — `refForNamedType()` moved from private method in `schema-emitter.ts` to standalone module. Resolves named TypeSpec types to `$ref` pointers.
- **`@summary` → `title` mapping** — `getSummary()` from TypeSpec compiler mapped to JSON Schema `title` keyword. Works on properties, models, and enums.
- **`@example` → `examples` mapping** — `getExamples()` + `serializeValueAsJson()` from TypeSpec compiler mapped to JSON Schema `examples` array. Handles string, numeric, boolean, array, and object example values.
- **`@visibility` → `readOnly`/`writeOnly` mapping** — `getVisibilityForClass()` with Lifecycle enum mapped to JSON Schema: `Read` only → `readOnly: true`, `Create`/`Update` only → `writeOnly: true`, both or neither → no keyword.
- **Info object spec compliance fields** — `info.contact`, `info.license`, `info.termsOfService`, `info.externalDocs` now supported via emitter options. Added `ContactObject`, `LicenseObject`, `ExternalDocumentationObject` types.
- **Constraint decorator tests expanded** (`test/compliance/constraint-decorators.test.ts`, 38 tests total, was 15) — added `$ref` constraint-skipping tests, `#deprecated` on `$ref` properties, negative constraint values, `@format` override, enum deprecation, pattern with special regex chars, multiple deprecated models cross-contamination, `@summary` (4 tests), `@example` (5 tests), `@visibility` (5 tests).
- **Info object compliance tests** (`test/compliance/info-object.test.ts`, 6 tests) — contact, license, termsOfService, externalDocs, absent fields, all-fields-simultaneously.
- **New protocol bindings integration tests** (`test/integration/new-protocol-bindings.test.ts`, 5 tests) — solace, anypointmq, ros2 bindings compiled through the full emitter pipeline.
- **`compileAndValidate` and `compileAndValidateOrThrow` accept emitter options** — enables testing emitter-option-driven features.
- **Constraint decorator mapping** (`src/constraint-mapper.ts`) — 11 TypeSpec stdlib constraint/metadata decorators are now correctly mapped to JSON Schema keywords: `@minValue`→`minimum`, `@maxValue`→`maximum`, `@minValueExclusive`→`exclusiveMinimum`, `@maxValueExclusive`→`exclusiveMaximum`, `@minLength`→`minLength`, `@maxLength`→`maxLength`, `@pattern`→`pattern`, `@format`→`format`, `@minItems`→`minItems`, `@maxItems`→`maxItems`, `#deprecated`→`deprecated`. Validation keywords are applied to inline schemas only (skipped on `$ref` schemas where siblings are ignored). `deprecated` is applied at both property and model/enum level.
- **Constraint decorator compliance tests** (`test/compliance/constraint-decorators.test.ts`, 15 tests) — numeric constraints, string constraints, array constraints, deprecation directive (property + model level), multiple constraints, absent decorators. All AJV-validated against AsyncAPI 3.1.0 JSON Schema.
- **`@typespec/versioning` integration** — `src/document-builder.ts` reads `@versioned` enum values from `@typespec/versioning` for `info.version`. Precedence: emitter `version` option > `@apiVersion` decorator > `@versioned` latest enum value > `"1.0.0"`. Test infrastructure auto-detects versioning imports. (`test/integration/versioning.test.ts`, 5 tests)
- **AsyncAPI Studio compatibility tests** (`test/validation/studio-compatibility.test.ts`, 9 tests) — verifies emitter output parses cleanly via `@asyncapi/parser` (the same parser used by AsyncAPI Studio). Validates `$ref` resolution, channel/operation/message/schema accessibility, and zero-diagnostic parsing for servers, security, Kafka bindings, reply operations, and complex multi-feature documents.
- **Document structure constraint tests** (`test/validation/document-structure.test.ts`, 8 tests) — verifies structural requirements downstream tools depend on: `$ref` resolution, channel addresses, message payloads, operation actions, schema type definitions, server transport info, and multi-message operations. (Renamed from `generator-compatibility.test.ts`.)
- **Type mapping completeness suite** (`test/compliance/type-mapping-completeness.test.ts`, 35 tests) — every TypeSpec scalar type now has a dedicated compilation test asserting correct JSON Schema `type` and `format` output. Covers all integer subtypes, floats, decimals, date/time types, bytes, url, tuples, literals, records, and edge cases.
- **Shared builder utilities tests** (`test/unit/shared-utils.test.ts`, 33 tests) — direct unit tests for `inferActionFromName`, `operationAction`, `extractChannelParameters`, `normalizeOAuth2Scopes`, `buildProtocolBinding`, `escapeRefToken`, and `$ref` construction helpers.
- **Idempotency tests** (`test/integration/idempotency.test.ts`, 4 tests) — verifies deterministic output: same input always produces byte-identical JSON and YAML, with deterministic key ordering.
- **Model composition & documentation propagation tests** (`test/compliance/model-composition.test.ts`, 15 tests) — multi-level inheritance, `@doc` propagation to models/properties/enums, nested `$ref` chains, `Record<NamedModel>`, union of string literals.
- **Decorator negative tests** (`test/integration/decorator-negative.test.ts`, 12 tests) — diagnostic error paths for `invalid-security-scheme-type`, `invalid-server-url`, `server-url-required`, `server-protocol-required`, `missing-channel-path`, `unsupported-protocol`, and emitter `description` option.
- **`splitSchemas` unit tests** (14 tests) — empty components, single schema extraction, `$ref` rewriting (main doc + schema files), non-schema `$ref` preservation, YAML extension, immutability, nested refs inside arrays.
- **`extractValue` edge case tests** (5 tests) — `circular` kind, `code` kind, null/non-object values, complex nested schemas.
- **Binding protocol fix regression tests** (10 tests) — solace (priority validation, range/type checks, server target, misplaced binding), anypointmq normalization, ros2 normalization, binding-only protocol acceptance.
- **Tuple fix regression tests** (2 tests) — tuple of named models and mixed primitives + named models validated against AsyncAPI 3.1 JSON Schema.
- **Binding field validation extensions** (7 tests) — max/min constraint violations, protocol without rules, target kind without rules.
- **Decorator combination tests** (11 tests) — `@defaultContentType`, multiple `@server`, void operations, enum explicit values, `@channel` + `@doc`, `@operationId`, `@messageId`.
- **Shared module barrel public-API contract tests** (4 tests) — verifies all exports exist, no unexpected runtime leaks, prototype overrides present, type-only exports compile.
- **Zero-clone duplication baseline** — `jscpd` threshold lowered from 8% to **0%** after a four-phase structural deduplication campaign (68 clones / 7.67% → 0 clones / 0%). Future regressions fail the gate immediately.
- **Structural deduplication helpers** — `DocumentBody` interface, `DiagnosticContext` interface, `makeConfigDecorator<T>` factory, `makeStringIdDecorator<T>` factory, `messageDecorator<K>` factory, `checkBound` HOF, `validatedDecorator` HOF, `iterNamedTypes` generator, `BuilderFn` type alias, `refOrFallback` / `returnConst` / `returnNone` private methods on `AsyncAPISchemaEmitter`.
- **Diagnostic code count corrected to 22** — 17 error + 5 warning codes, all compile-time validated via `$lib.reportDiagnostic()`. (Was documented as 18; `invalid-operation-id`, `invalid-message-id`, `invalid-binding-field`, and `invalid-bindings-config` were undercounted.)

### Changed

- **Lint tools pinned as devDependencies** — oxlint 1.78.0 and jscpd 4.0.9 now resolve from `node_modules/.bin`, not unpinned system binaries. GitHub CI (`ubuntu-latest`) previously failed `pnpm run verify` with `command not found`; local gates were exposed to host tool drift. (`b6da64c`)
- **`file-type` emitter option narrowed** — accepts `"json" | "yaml" | "yml"` string or `{ format, pretty, indent }` object; `pretty`/`indent` are now honored instead of silently ignored. (`7f6c9b1`)
- **Dead code remediation** — `src/state-writers.ts` reduced from 434→329 lines (removed 5 never-called `store*Trait`/`store*Parameter` wrappers; `storeMulti` is used directly) and `src/minimal-decorators.ts` from 409→328 lines (inlined `applyStringIdDecorator` into `makeStringIdDecorator`). 5 unused type imports cleaned.
- **BREAKING: Model inheritance uses `allOf` instead of property flattening** — `model Derived extends Base` previously flattened all base properties into the derived schema. Now emits `allOf: [{ $ref: "#/components/schemas/Base" }]` with only the derived model's own properties. Consumers parsing flattened output must update to resolve `allOf` refs.
- **BREAKING: Union of model types emits `oneOf` instead of `anyOf`** — TypeSpec unions are exclusive; `oneOf` correctly reflects this. Mixed-type unions (`string | int32`) still use `anyOf`.
- **`@typespec/*` moved to `peerDependencies`** — `@typespec/compiler`, `@typespec/asset-emitter`, `@typespec/versioning` are now peer dependencies (matching TypeSpec emitter convention). Only `yaml` remains as a regular dependency. All three are also in `devDependencies` for local development.
- **Metadata application consolidated** — `applyDocDescription` moved from `schema-emitter.ts` to `constraint-mapper.ts`. New `applyMetadata()` convenience function calls doc, deprecated, summary, and examples in one call. `modelDeclaration` and `enumDeclaration` now use single `applyMetadata` call instead of 4 separate calls. `collectModelProperties` inline doc code removed (handled by `applyConstraints`). `schema-emitter.ts` reduced from 335 to 314 lines.
- **`ParsedAsyncAPIDocument.asyncapi` tightened** from `string` to `"3.1.0"` literal type — makes impossible states unrepresentable.
- **Protocol count updated to 22** — `solace`, `anypointmq`, `ros2` added to `PROTOCOLS` array in `constants/protocols.ts` (were already in `generated-bindings.ts` but missing from the protocol validation list).
- **BDD tests rewritten** — Dead Cucumber infrastructure removed. `user-behaviors.test.ts` rewritten with 23 real end-to-end behavior tests covering channels, protocol bindings, path templates, security, servers, messages, invalid config, document structure, and namespace bindings.
- **`@typespec/versioning`** added as a runtime dependency.
- **Shared module JSDoc rewritten** — honest two-tier split: protocol-neutral exports (`JsonSchema`, `SchemaRef`, `SchemaMap`, `extractValue`, `intrinsicToSchema`) vs AsyncAPI-bound convenience (`generateSchemas`, `AsyncAPISchemaEmitter`). Old doc falsely claimed "without pulling in AsyncAPI-specific types."
- **Test imports redirected through public barrel** — all shared-module test imports now go through `src/shared/index.js`, exercising the barrel rather than internal module paths.
- **`JsonSchema.items` type broadened** from `JsonSchema` to `JsonSchema | JsonSchema[]` to support JSON Schema tuple validation.
- **Builder architecture** — `buildAsyncAPIDocument()` split into 8 builder files under `src/builders/` (operation-discovery, message-builder, operation-builder, channel-builder, server-builder, security-builder, shared-utils, types). Was a 315-line monolith.

### Fixed

- **Split-schemas no longer drops non-schema components** — `splitSchemas()` deleted the whole `components` object when only `schemas` was extracted, losing `tags`/`operationTraits`/`bindings` from split output. (`7f6c9b1`)
- **Stale livesession/xyd golden file** — fixture was synced with an upstream rename but the golden never regenerated; test had failed since Aug 6. Regenerated via new `scripts/regenerate-golden.ts`. (`7f6c9b1`)
- **Schema `$ref` RFC 6901 escaping** — `refForNamedType()` reuses `refSchema()` so `~` and `/` in names escape consistently (`~0`/`~1`). (`7f6c9b1`)
- **5 tautological tests + 1 tautological suite** — `test/validation/protocol-bindings.test.ts` deleted (tested its own helper with factually wrong claims: `bindingVersion "0.5.0 standard"` on all protocols, invalid `websocket` binding key); remaining tautologies rewritten with real, empirically verified assertions. (`b6da64c`)
- **Security scheme format corrected to AsyncAPI 3.1** — `components.securitySchemes` entries now use the 3.1 format (`type` field with correct scheme types) instead of the deprecated 2.x format.
- **CI workflow broken by pnpm migration** — `.github/workflows/ci.yml` still used `bun install`/`bun run`/`bun test` after the project migrated to pnpm and deleted `bun.lock`, so every CI run failed at `bun install --frozen-lockfile`. Rewritten to install via pnpm, run `build`/`lint`/`test`/`coverage:gate`/`duplicate` through pnpm, and keep Bun only for the coverage step (which requires Bun's native runtime coverage). Added `pnpm/action-setup` + `actions/setup-node` (cache: pnpm) alongside the existing `oven-sh/setup-bun`.
- **Protocol split-brain bug** (critical) — `solace`, `anypointmq`, `ros2` existed in `generated-bindings.ts` (binding specs) but were missing from `PROTOCOLS` in `constants/protocols.ts`. The `@protocol` decorator rejected them as `unsupported-protocol` while the binding validator accepted them. Fixed by adding all three to the `PROTOCOLS` array.
- **Binding protocol gap** (critical bug) — `normalizeBindingKey()` only checked `isSupportedProtocol()` (19 server protocols). Three binding-only protocols (`solace`, `anypointmq`, `ros2`) were rejected as `unknown-binding-protocol`. Added `hasProtocolBindings()` fallback check in `binding-validator.ts`. (`49b4241`)
- **Tuple of named models** (critical bug) — `tuple()` and `typeToSchema()` used `extractValue(emitTypeReference())` which returns identical `{ properties: {}, type: "object" }` objects for named models, producing invalid JSON Schema with duplicate enum entries. Both now use `refForNamedType()` for named model elements. (`0226deb`)

### Removed

- **`nullable` and `xml` fields from `JsonSchema`** — dead code. `nullable` is an OpenAPI 3.0 concept not in JSON Schema Draft-07 / AsyncAPI 3.1; `xml` was declared but never generated or read by any decorator.
- **Linter strategy verification test** (`test/unit/linter-strategy.test.ts`) — anti-pattern: nested `execSync` process spawning inside vitest, tautological (tests that the linter passes by running the linter), added 4.3s overhead.
- **Dead Cucumber BDD infrastructure** — `test/bdd/support/world.ts` (6 unimplemented stubs), `test/bdd/features/core-typespec-to-asyncapi.feature`, `test/bdd/package.json`, `test/bdd/tsconfig.json`. `@cucumber/cucumber` was never installed; all step definitions were stubs.
- **Dead test harness** — `test/core/unified-test-infrastructure.ts` (108 lines, zero imports). Abandoned migration artifact.

## [0.2.0-beta] - 2026-07-22

### Added

- **AsyncAPI 3.1.0 spec target** — bumped from 3.0.0 (`ASYNCAPI_SPEC_VERSION` in `document-builder.ts`, type literal in `asyncapi-document.ts`). The 3.1.0 delta is purely additive (ROS 2 bindings); no breaking changes.
- **Full protocol binding support** (Kafka, AMQP, MQTT, WebSocket, HTTP) — typed binding version constants (`src/constants/binding-versions.ts`), `normalizeBindingProtocol()` mapping `wss`→`ws` for binding keys, `VALID_BINDING_VERSIONS` with validation.
- **Binding validation** (`src/validation/binding-validator.ts`) — `processBindings()` normalizes binding keys, validates versions, auto-injects `bindingVersion` when missing. Three warning diagnostics: `unknown-binding-protocol`, `invalid-binding-version`, `misplaced-binding`.
- **Binding placement validation** — `BINDING_PLACEMENT` matrix (5 protocols × 4 target kinds) warns when a binding is placed on a target kind the AsyncAPI spec doesn't define (e.g., `ws` on an Operation). `misplaced-binding` diagnostic. `supportsBindingPlacement()` and `getValidPlacements()` in `binding-versions.ts`.
- **Protocol alias normalization** — friendly aliases (`websocket`→`ws`, `websockets`→`wss`) accepted as input and normalized to canonical AsyncAPI binding keys via `normalizeProtocol()`. Resolves the `websocket`/`ws` split-brain.
- **`@protocol` decorator validation** — unknown protocols now emit an `unsupported-protocol` diagnostic instead of silently producing invalid output.
- **URL validation for `@server`** — `isValidUrl()` helper and `invalid-server-url` diagnostic. Pragmatic validation (rejects empty/whitespace/control chars; accepts AsyncAPI host-string format).
- **`@service` decorator compatibility** — emitter now reads `@service` title via `listServices()` for `info.title` (emitter options take precedence). Resolves UX trap for OpenAPI migrants.
- **OAuth2 `scopes`→`availableScopes` runtime transformation** — `normalizeOAuth2Scopes()` in `document-builder.ts` transforms legacy `scopes` input key to `availableScopes` at output time. Both keys accepted as input.
- **AsyncAPI 3.1 spec compliance test suite** (78 tests across 6 files in `test/compliance/`) — document structure, schema types, `$ref` chain, servers/security, protocol bindings, edge cases. All validated against official AsyncAPI 3.1.0 JSON Schema via AJV.
- **Reusable AJV schema validation harness** (`test/utils/schema-validator.ts`) — `compileAndValidateOrThrow()` validates emitter output against official AsyncAPI 3.1.0 JSON Schema.
- **External `.tsp` compilation tests** (16 patterns from 5 projects covering branded types, generics, spread, deep inheritance, enums, unions, multi-server).
- **Regression test suite** (`test/validation/schema-emitter-regression.test.ts`, 16 tests) covering `refForNamedType`, `Record<>` mapping, and every `typeToSchema` branch.
- **Semantic `$ref` resolution tests** (`test/validation/semantic-ref-resolution.test.ts`, 22 tests) verifying every `$ref` in every example resolves to a real target.
- **Binding placement tests** — `test/unit/binding-placement.test.ts` (29 unit tests), `test/integration/binding-placement.test.ts` (6 integration tests).
- **Oxlint integration** — `.oxlintrc.json` configured for strict-mode linting (`oxlint . --deny-warnings` passes with 0 errors, 0 warnings). Sensible thresholds for size-limit rules, test-scoped overrides.
- **Diagnostic registry unified** — all 18 codes declared in `src/lib.ts` via `$lib.reportDiagnostic()` with compile-time validation (`code: keyof typeof $lib.diagnostics`). Split-brain structurally impossible to reintroduce.
- **`OperationAction` named type** (`"send" | "receive"`) extracted from inline string literals.
- **`SecurityRequirement` type** (`Record<string, string[]>`) — distinguishes security scheme definitions from security requirements.
- **`$ref` construction helpers** centralized in domain model (`ref()`, `refSchema()`, `refMessage()`, `refChannel()`).
- **`nameOfType()` helper** — type-safe replacement for `as { name: string }` casts, using `"name" in type` narrowing.
- **`operationAction()` named function** — replaces inline `opData.type === "publish" ? "send" : "receive"` ternary.
- **`buildProtocolBinding()` helper** — properly consumes `ProtocolConfigData` discriminated union instead of generic bag access.
- **Domain Language glossary** (`docs/DOMAIN_LANGUAGE.md`).

### Changed

- **`ProtocolConfigData` is now a discriminated union** (`KafkaConfigData | WebSocketConfigData | MqttConfigData | GenericProtocolConfigData`) on `protocol`, making impossible states (e.g., `qos` on a Kafka config) unrepresentable.
- **Document model type-tightened:** `ServerObject.protocol: string` → `AsyncAPIProtocol`, `OperationObject.bindings: Record<string, unknown>` → `ProtocolBindings`.
- **Security scheme types corrected** to match AsyncAPI 3.1 spec exactly: removed 4 invalid types (`sasl`, `mutualTLS`, `external`, `oauthBearer`); added 4 valid types (`httpApiKey`, `userPassword`, `symmetricEncryption`, `asymmetricEncryption`).
- **`SecurityScheme.in` type tightened** from `"user" | "password" | "query" | "header" | "cookie"` to `"query" | "header" | "cookie"` per AsyncAPI 3.1 spec (API key locations only).
- **`OAuth2Flow.scopes` renamed to `availableScopes`** per AsyncAPI 3.1 spec.
- **`ServerObject.security` and `OperationObject.security`** changed from `SecurityScheme[]` to `SecurityRequirement[]`.
- **`intrinsicToSchema()` now emits `format`** for all integer subtypes (`uint8`–`uint64`, `safeint`) for consistency with `int8`–`int64`.
- **`normalizeProtocol()` and `SUPPORTED_PROTOCOLS`** typed as `AsyncAPIProtocol` (was `string`).
- **`TagData` consolidated** with `Tag[]` from the domain model (eliminates duplicate type).
- **`engines.node` set to `>=20.11`** (requires `import.meta.dirname`).
- **Test runner migrated** from `bun:test` to `vitest` (Bun OOM crashes with large test suites — documented memory leaks).
- **Test count grew** from 301 to 551 (78 compliance tests + 16 external spec tests + 37 binding placement tests + 19 regression/semantic tests).
- **`extractValue` uses discriminated union narrowing** on `EmitEntity.kind` instead of unsafe casts.
- **Regex unicode safety** — all regexes use `/u` flag and named capture groups.
- **Explicit return types** added to all `storeXxx` functions and `collectProperties`.
- **Import-then-re-export** replaced with direct `export ... from` in `index.ts` and `tsp-index.ts`.
- **`buildAsyncAPIDocument()` flattened** — reduced nesting depth in `generateSchemas()` via guard clauses.

### Fixed

- **Multi-security overwrite bug** — `storeSecurityConfig` was overwriting on second `@security` call; changed to array accumulation so multiple security schemes on one namespace work correctly.
- **Arrays of named models** (`Item[]`) now emit `items: { $ref: "#/components/schemas/Item" }` instead of `items: { type: "string" }`.
- **`Record<string>`** now emits `{ type: "object", additionalProperties: { type: "string" } }` instead of `{ type: "array" }`.
- **`Record<Item>`** now emits `{ $ref: "..." }` in `additionalProperties`.
- **`test/e2e/realworld-ecommerce.test.ts`** inline spec corrected: removed Kafka channel-binding fields in wrong location, `websocket`→`ws`, `apiKey`→`httpApiKey`, `location`→`in`, `scopes`→`availableScopes`, added AsyncAPI 3.1 JSON Schema validation.
- **`compileAsyncAPI` test helper** now extracts actual output filename from virtual FS instead of hardcoding "asyncapi.yaml".
- **`storeTags` data model** — was storing as comma-separated string, now stores as proper `Tag[]`.
- **Silent error swallowing** — `generateSchemas()` catch block now logs errors via `console.error` instead of bare `catch {}`.
- **13 failing tests fixed** — multiple-blockless-namespace errors in external specs, `outputFiles` map key access patterns, `compileAsyncAPIWithoutErrors` error handling.

### Removed

- **Dead coverage devDependencies** — `@vitest/coverage-v8`, `@vitest/coverage-istanbul`, `c8` (non-functional — TypeSpec loads emitter from `dist/*.js` as opaque modules).
- **`src/domain/models/bindings.ts`** deleted (177 lines, zero imports) — dead code, runtime uses `ProtocolBindings` type alias.
- **`src/constants/index.ts`** deleted entirely — all exports (`ASYNCAPI_VERSION`, `ASYNCAPI_VERSIONS`, `DEFAULT_CONFIG`, etc.) had zero importers. Single version source of truth: `ASYNCAPI_SPEC_VERSION` in `document-builder.ts`.
- **Dead state fields removed** — `CorrelationIdData.property`, `OperationTypeData.tags`, `OperationTypeData.description` (never read by the emitter).
- **`@correlationId` decorator `property` parameter** removed (dead — only `location` is used in output).
- **Dead test harness** (`test/integration/harness.ts`) — `IntegrationTestHarness` class that ignored its parameter and returned hardcoded mock objects. Never imported.

### Closed

- GitHub #54: Error type hierarchy — closed as YAGNI (2 throw calls, 14 diagnostics, 5-class hierarchy is overengineering)
- GitHub #160: Bun-Compatible Test Patterns — moot after vitest migration
- GitHub #229: RFC 3986 URL Validation — partially addressed via pragmatic `isValidUrl()`

## [0.1.0-alpha] - 2026-07-14

First alpha release. Full Pareto recovery from analysis paralysis.

### Added

- Nested model `$ref`: named user models/enums/scalars use `$ref: "#/components/schemas/Name"` instead of inlining
- Channel parameters: `{var}` expressions in channel addresses emit `parameters` objects
- Server variables: `{var}` expressions in server hosts emit `variables` objects
- `EmitterOptions` model in `lib/main.tsp` for IDE autocomplete
- Decorator output tests (`test/integration/decorator-output.test.ts` — 8 tests)
- Negative tests (`test/integration/negative-tests.test.ts` — 6 tests)
- Architecture Decision Record: `docs/adr/0001-use-asset-emitter-not-alloy.md`
- Domain Language glossary: `docs/DOMAIN_LANGUAGE.md`
- Roadmap: `ROADMAP.md` with near/mid/long-term vision
- Working examples: `examples/simple/`, `examples/kafka/`, `examples/multi-channel/`
- GitHub Actions CI: clean build + lint + test workflow

### Changed

- Version bumped from `0.0.1` to `0.1.0-alpha`
- Zero `any` types in `emitter.ts` (was 36 explicit `any`)
- `extractValue` uses discriminated union narrowing on `EmitEntity.kind` instead of unsafe casts
- `collectAllStdlibNames` uses `program.getGlobalNamespaceType()` instead of `as any` cast
- `lib.ts` trimmed from 273 to 90 lines — removed dead diagnostics, dead state entries, excessive JSDoc
- `options.ts` simplified from 244 to 4 lines (pure re-export) — all AJV validation removed
- ESLint config rewritten — removed Effect.TS rules that banned throw/try/catch/Promise
- All Effect.TS imports removed from test files
- `@tags`, `@correlationId`, `@header`, `@bindings` now applied to ALL registered messages

### Removed

- Dependencies: `@alloy-js/core`, `@effect/schema`, `@typespec/emitter-framework`, `@typespec/rest`, `asyncapi-validator`, `@types/js-yaml`, `@typespec/versioning`
- `effect`, `vitest`, `@vitest/coverage-v8` from devDependencies (nothing imports them)
- `vitest.config.ts` (tests use `bun:test`)
- 417 stale docs archived to `docs/_archive/`
- Dead test helpers: `clean-test-helper.ts`, `library-test-helper.ts`, `simple-test-helper.ts`, `emitter-test-helpers.ts`
- Dead test files: `options.test.ts`, `security-validation.test.ts`, `options-integration.test.ts`
- 9 dead loose test scripts (non-`.test.ts` files)
- `scripts/` directory (13 dead files)
- `test/fixtures/`, `test/scratch/`, dead `.tsp` files in `test/`
- 14 loose `.tsp` files in `examples/`
- Dead config: `.effect-arch-lint.yml`, `test-baselines.json`, `test-regression-baselines.json`, `test-metrics-history.json`
- 3 bloated GitHub Actions workflows replaced by single clean workflow

### Fixed

- `compileAsyncAPI` test helper now extracts actual output filename from virtual FS instead of hardcoding "asyncapi.yaml"
- `clean:test` script uses `trash` instead of `rm`
- All 5 lint warnings resolved (0 errors, 0 warnings)
