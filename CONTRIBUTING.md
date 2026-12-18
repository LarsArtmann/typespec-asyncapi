# Contributing to TypeSpec AsyncAPI Emitter

## Development Setup

Requirements: Nix (flake) and pnpm. All commands run inside the dev shell.

```bash
git clone https://github.com/LarsArtmann/typespec-asyncapi
cd typespec-asyncapi
nix develop .#default
pnpm install
pnpm run build
pnpm run test
```

Use `pnpm` for everything. Never `npm`/`npx` in the workspace. Bun runs the
`.ts` scripts under `scripts/` and the coverage run (see Testing); it is not a
package manager or a test runner here. Run every bun-using script inside the
Nix dev shell: the system `bun` has failed silently outside it.

## Commands

```bash
pnpm run build              # TypeScript compilation (0 errors required)
pnpm run test               # Run the suite via vitest
pnpm run lint               # ESLint (type-aware, src/) + oxlint (all files)
pnpm run lint:eslint        # Faster iteration on the type-aware half
pnpm run lint:ox            # Faster iteration on the style half
pnpm run typecheck          # Typecheck the emitter (tsc --noEmit)
pnpm run typecheck:test     # Typecheck the test suite (tsconfig.test.json)
pnpm run verify             # FULL gate: build + lint + typecheck + brand + tests + coverage gate + duplication
pnpm run duplicate          # jscpd structural-clone scan (0 clones required)
pnpm run check-examples     # Compile examples/ with 0 diagnostics + AJV-validate each
pnpm run brand:generate     # Regenerate brand SVGs/components (never edit them by hand)
pnpm run brand:check        # Byte-compare generated brand artifacts
pnpm --filter typespec-asyncapi-website run check   # Docs site: astro check, build, links, CSP
```

`pnpm run verify` is the commit gate: every change must pass it before you
push. The pre-commit hook runs the same gate.

## Project Structure

```
src/
  index.ts                       $onEmit entry point
  emitter.ts                     Output writing, split-schemas handling
  schema-emitter.ts              AsyncAPISchemaEmitter (TypeEmitter-based)
  schema-generator.ts            generateSchemas() — the asset-emitter seam
  document-builder.ts            Document assembly; delegates to builders/
  builders/                      Channel/operation/message/server/components builders
  decorators.ts                  Unified decorator registry
  lib.ts                         TypeSpec library definition + diagnostics registry
  state.ts / state-writers.ts    Decorator state consolidation and writing
  shared/                        Cross-emitter exports (@lars-artmann/typespec-asyncapi/shared)
  importer/                      typespec-asyncapi-import: an AsyncAPI 3.1 file becomes main.tsp
  validation/                    Binding validation
  constants/                     Protocols + generated binding specs
lib/
  main.tsp                       TypeSpec decorator declarations
test/
  utils/test-helpers.ts          Programmatic compilation API (createTester)
  compliance/                    AsyncAPI 3.1 spec-compliance suite (AJV-validated)
  golden/                        Golden-file locks (regenerate: bun run scripts/regenerate-golden.ts)
  unit/ integration/ e2e/ property/ realworld/ ...
scripts/                         Build/verification tooling (run via bun run)
examples/                        pnpm-workspace examples linking the emitter
website/                         Docs site (Astro/Starlight) — part of the workspace
```

## Architecture

The emitter extends `TypeEmitter` from `@typespec/asset-emitter` (same
approach as `@typespec/openapi3`). The flow is:

1. `$onEmit(context)` entry point
2. `consolidateAsyncAPIState(program)` reads decorator state into a typed `AsyncAPIConsolidatedState`
3. `generateSchemas(context)` uses the AssetEmitter to produce JSON schemas for models
4. `buildAsyncAPIDocument(state, schemas, options)` assembles the AsyncAPI 3.1 document
5. `emitFile()` writes YAML or JSON output

### AsyncAPI 3.1 `$ref` Chain

The document MUST follow this reference chain for spec compliance:

```
operations → #/channels/{id}/messages/{id}
channels → #/components/messages/{id}
components.messages → #/components/schemas/{name}
```

Operations MUST NOT reference `#/components/messages/` directly.

## Testing

Tests run on **Vitest** (Node) with the TypeSpec compiler testing API
(`createTester`). All compilation is programmatic via
`test/utils/test-helpers.ts` — no process spawning.

**Build before testing emitter changes.** The compiler loads the emitter
from `dist/` through a virtual filesystem — a stale `dist/` means you are
testing old code.

Coverage runs via `bun test --coverage` (not vitest/c8): only Bun's
runtime-level coverage sees the dynamically loaded `dist/*.js` files. The
gate (`scripts/coverage-gate.ts`) enforces 75% per file. Flake protection:
`scripts/coverage-run.ts` wraps the invocation with a summary check and
per-attempt logs under `coverage/flake-logs/`.

The diagnostics registry is count-locked: adding a code in `src/lib.ts`
requires updating the documented count (see `test/unit/diagnostic-count.test.ts`).

### Golden Files

`test/golden/` holds verified-correct output in `*.expected.yaml` files.
Each test compares its file with what the emitter writes for its fixture,
after parsing, except the intrinsic lock, which compares the text. After
an intentional output change, write the emitter's output over the affected
file (compile the fixture in a throwaway script) and review the diff.
`bun run scripts/regenerate-golden.ts` rewrites one file only,
`test/realworld/golden/livesession-xyd.json`.

### Schema Validation

The compliance suite validates emitter output against the official
AsyncAPI 3.1.0 JSON Schema via AJV (`compileAndValidateOrThrow()`).

### Documentation Code Blocks

`test/unit/docs-code-blocks.test.ts` compiles every `typespec` block of
`README.md` and `website/src/content/docs/`, alone or after the blocks above
it on its page, and compares every YAML block that opens with `asyncapi:`
with the emitter's output. After a change to the emitter's output or to an
example, run it and copy what it reports.

## Releasing

A release is staged, not pushed straight to npm:

1. Bump `package.json` and `CHANGELOG.md`, push, then run
   `pnpm run release:preflight` on that master commit. It stops at the first
   problem and never tags.
2. Push an annotated `v<version>` tag. `release.yml` runs the gate and stages
   the package on npm with provenance.
3. A maintainer approves the staged version on npmjs.com. The approval needs a
   person's two-factor authentication, so it cannot run in CI.
4. Run `gh workflow run finalize-release.yml -f version=<version>` for the
   GitHub release, then deploy the website with `nix run .#deploy-website`.

## Pull Request Checklist

- Full gate passes: `pnpm run verify`
- A change under `website/` also passes `pnpm --filter typespec-asyncapi-website run check`
- Output is spec-compliant (compliance suite + golden files + AJV)
- New features include tests (compliance or golden coverage)
- New diagnostics are declared in `src/lib.ts` with the count updated
- A TypeSpec block added to the README or the docs compiles as printed
- User-visible changes are recorded in `CHANGELOG.md` under `[Unreleased]`

## Commit Messages

The subject says what changes, as one sentence in the imperative that a
reader understands without the diff; the body says why. The history carries no
`feat:` or `fix:` prefixes:

```
Emit a union of models as anyOf unless a literal tag makes it exclusive
Make every TypeSpec code block of the documentation compile as printed
```

## Code Style

- TypeScript strict mode with `noUncheckedIndexedAccess`
- Source files under 400 lines (oxlint-enforced); extract when approaching
- No `any` types in source code
- Functional style: pure functions, early returns, composition
- Match existing patterns in the codebase
