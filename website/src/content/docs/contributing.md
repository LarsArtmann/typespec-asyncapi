---
title: Contributing
description: Development setup, verification gates, and release process.
head:
  - tag: meta
    attrs:
      property: og:image
      content: "https://typespec-asyncapi.lars.software/og/contributing.png"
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
      content: "Contributing — typespec-asyncapi"
  - tag: meta
    attrs:
      name: twitter:image
      content: "https://typespec-asyncapi.lars.software/og/contributing.png"
---

Contributions are welcome — issues, docs improvements, and PRs.

## Development setup

```bash
git clone https://github.com/LarsArtmann/typespec-asyncapi
cd typespec-asyncapi
pnpm install
pnpm run build     # Build TypeScript (0 errors)
pnpm run lint      # ESLint + oxlint (0 errors, 0 warnings)
```

Run all commands inside `nix develop .#default` to get the pinned toolchain (pnpm + bun + Node.js). Use `pnpm` for package management and scripts.

## The verification gate

```bash
pnpm run verify
```

Runs the full gate: build, lint, test typecheck, the brand check, the complete vitest suite, coverage gate (75% minimum per file), and clone detection (0% threshold). A change under `website/` also passes `pnpm --filter typespec-asyncapi-website run check`, which CI runs after the gate.

Every `typespec` block of the README and of these pages is compiled by `test/unit/docs-code-blocks.test.ts`, so an example that does not compile as printed fails the suite.

:::note
Tests run via vitest, but coverage runs via `bun test --coverage`: the TypeSpec compiler loads the emitter from `dist/` through a virtual filesystem, and only Bun's native runtime coverage sees those dynamically loaded files.
:::

## Project layout

- `src/` — the emitter (schema generation, document builders, decorators, validation)
- `lib/main.tsp` — the TypeSpec library surface (32 decorators, `EmitterOptions` model)
- `test/` — compliance, golden, property, integration, e2e, realworld suites
- `examples/` — 17 runnable examples, all CI-validated
- `website/` — this documentation site (Astro + Starlight)

## Releasing

A release is staged, not pushed straight to npm. A maintainer bumps `package.json` and `CHANGELOG.md`, passes `pnpm run release:preflight` on the pushed master commit, and pushes an annotated `v*` tag. The `release.yml` workflow then runs the gate and stages the package on npm with provenance attestation. Nothing reaches npm until a maintainer approves the staged version on npmjs.com; the GitHub release follows through `finalize-release.yml`. The steps are in `CONTRIBUTING.md` in the repository.

## Where to go next

- [GitHub issues](https://github.com/LarsArtmann/typespec-asyncapi/issues) — open bugs and feature requests
- [Related Tools](/related-tools/) — the ecosystem around the emitter
