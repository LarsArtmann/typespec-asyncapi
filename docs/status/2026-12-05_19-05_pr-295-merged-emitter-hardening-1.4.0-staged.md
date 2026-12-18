# PR #295 merged, emitter hardened, 1.4.0 staged

**Date:** 2026-12-05 19:05 CET
**PR:** [#295](https://github.com/LarsArtmann/typespec-asyncapi/pull/295) "feat: add AsyncAPI 3.1 import CLI" (baywet), squash-merged as `ac8dad41`
**Master head:** `898220ea` `chore(release): bump version to 1.4.0`, tag `v1.4.0`
**npm:** 1.4.0 STAGED by Release run 47556297850 (verify and stage green); `latest` is still 1.3.0 until the staged version is approved
**Shipped (note of 2026-12-18; the text below is unchanged):** the staged 1.4.0 went live. Finalize run 47563232977 succeeded and npm showed `latest: 1.4.0` on 2026-12-06 (docs/status/2026-12-06_02-01:17); `latest` was 1.4.1 by 2026-12-09 (docs/status/2026-12-09_02-27:16).

---

## a) Fully done

| # | Item | Evidence |
| - | ---- | -------- |
| 1 | Importer review round 4: probes against the documentation found and fixed an empty property name crashing the schema converter, contradictory "Field is not imported" warnings for reusable components that are inlined, a misleading warning for nested schemas without `type`, and a stray pointer on whole-file errors | `6e5222cd`, `c1cb5338`, `5ef29f70` |
| 2 | Emitter: a model property named like an `Object.prototype` member (`constructor`, `toString`) was silently dropped; fixed in `collectModelProperties` | `df76623b`, `test/compliance/prototype-named-properties.test.ts` |
| 3 | CodeRabbit full reviews on the final commits: six findings fixed, one follow-up finding fixed; 27 review threads, none unresolved | `aa9a2e7c`, `e62e7964` |
| 4 | PR body rewritten (follow-up commits, current verification); approved and squash-merged | `ac8dad41`, mergeable and clean, CI green |
| 5 | Website deployed from the merged master; the Import CLI reference page is live with the final wording | `https://typespec-asyncapi.lars.software/reference/import-cli/` fetched and read back |
| 6 | Emitter hardening on master: every dictionary keyed by a user-chosen name goes through `getOwn`/`setOwn` (`src/domain/name-map.ts`), so channels, messages, operations, servers, server variables, schemas, traits and security schemes keep names like `valueOf` or `toString`; `@reusableServer` keeps every definition on a namespace (a second one used to overwrite the first) | `1c48a92e`, `test/compliance/prototype-named-keys.test.ts` (3 tests) |
| 7 | Docs on master: FEATURES.md gains an Import section, TODO_LIST closes the PR #295 review track | `409c0bc2` |
| 8 | Release commit: version, CHANGELOG heading, site changelog entry, FAQ version, FEATURES header, regenerated stats; frozen lockfile install, verify and website check green | `898220ea`, 1418 tests, 95.8% average line coverage, 0 clones |
| 9 | Tag `v1.4.0` pushed; Release workflow verify and stage jobs green | run 47556297850 |

## b) Needs the owner

| # | Item | What to do |
| - | ---- | ---------- |
| 1 | Approve the staged 1.4.0 on npmjs.com (2FA). CI cannot do this | then `gh workflow run finalize-release.yml -f version=1.4.0`, then `nix run .#deploy-website` so the site shows 1.4.0 as current |

## c) Open follow-ups

| # | Item | Where |
| - | ---- | ----- |
| 1 | Metadata (summary, tags, traits, bindings, security refs, replies) is dropped when `@operationId` differs from the declaration name; the importer warns about it today | TODO_LIST |
| 2 | Importer: a nested schema without `type` becomes `unknown` and loses its properties (warned); inferring `type: object` would keep them | TODO_LIST |
| 3 | `@security` without a `scheme` is accepted silently | TODO_LIST |
| 4 | Playwright smoke test red on master since 2026-11-23: it asserted the zero-height `header` wrapper, not the fixed navigation bar; test fix pushed, to be confirmed by CI | `website/tests/e2e/smoke.spec.ts` |
| 5 | Dependabot Updates keep failing in `website/video` (npm_and_yarn); the docs-gates battery is still red (92 unharvested items), untouched today | master |

## d) Lessons

- A `/tmp` worktree with uncommitted edits was removed by the tmp cleaner during a long session pause; scratch worktrees now live under `~/.cache/worktrees`.
- Probe TypeSpec must be validated before it can prove anything: three probe sources were invalid (decorators below the namespace line, `@service` with `version`, an identifier instead of a string).
- Per-file fixes in many builders produced identical import runs; the zero-clone gate caught them and the shared `_imports.ts` re-export resolved them.

## e) Verification

- On the PR head `e62e7964`: `pnpm run verify` (1415 tests, 0 clones), `pnpm run check-examples` (15 examples), website check.
- On master `1c48a92e`: `pnpm run verify` (1418 tests, 95.8% coverage, 0 clones), check-examples, website check; CI green.
- On the release commit `898220ea`: `pnpm install --frozen-lockfile`, verify, website check; Release workflow verify job green.

## f) Next steps

1. Owner: approve 1.4.0 on npmjs.com.
2. Run `gh workflow run finalize-release.yml -f version=1.4.0`; confirm the GitHub release and `npm view @lars-artmann/typespec-asyncapi version`.
3. Redeploy the website; update the AGENTS.md release line from STAGED to shipped.
4. Start the `@operationId` metadata fix (TODO_LIST).
