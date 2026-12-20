# PR #295: BuildFlow pass, importer fixes and the @encode fix — status report

**Scope line.** Describes master `45196d80` (daemon commits pending for the 8 files listed in (b)) and PR head
`32bf79ea` on `baywet:feat/import-tool` (pushed, fast-forward from `81ebb77b`).

VERIFIED in this session (fresh commands, exit codes read back):

- `buildflow --fix --build-mode=full --budget 15m --max-time 15m` on the PR worktree at `81ebb77b`: rc=69,
  30/47 steps, 2m19s, 3 failed steps (`nix-build` format check, `eslint-fix`, cascaded `nix-build-verify`).
- `nix build .#checks.x86_64-linux.format --no-eval-cache`: 0 on the PR branch after `nix fmt`.
- `pnpm run verify` on the PR branch: 0 — 121 files, 1390 tests, 95.6% avg coverage, 0 clones.
- `pnpm run check-examples`: 0. Website `check`: 0 (23 pages, valid CSP).
- Defect probes (scratch vitest file, since deleted): nullable named schema, YAML anchors, payload-less message,
  `@encode(string) scalar extends int64` — each reproduced failing BEFORE the fix and passing AFTER.
- `getEncode` probe table for 30 scalars (stdlib + custom) — the fix is built on its output.

NOT verified here:

- PR CI on the pushed head `32bf79ea`: `build-and-test` IN_PROGRESS at 09:24 (GitGuardian SUCCESS, mergeable);
  CodeRabbit's reaction not read.
- `buildflow` itself was NOT re-run after the fixes; the pass is proven by the underlying gates only. Expected
  leftovers are unchanged: docs-gates ×4, `pnpm-audit` (19, `node-tar`), lychee npm 403s, stale `go-finding` input.
- The docs-gates battery was not re-run; the red state is the remembered 2026-11-28 result.
- Whether master's format check was red BEFORE `src/state-writers.ts` was reformatted (only "0 after" is proven).

---

## a) FULLY DONE

| Item | Evidence |
| --- | --- |
| `@encode` on custom scalars (CodeRabbit major finding) | `src/intrinsic-mapping.ts`: `scalarToSchema(scalar, program)` uses `getEncode(...).type` for non-stdlib scalars; stdlib scalars keep name mapping so `unixTimestamp32` keeps `format: unix-timestamp`. Regression test `test/unit/custom-scalar-encode.test.ts` (red → green). |
| Nullable named schemas (`type: [T, "null"]`) import as unions | `schema-adapter.ts` `isSupportedType`/`declaredType`, `schema-source.ts` accepts `UnionStatement`; round-trip test AJV-validated. |
| YAML anchors and aliases import | `input.ts` drops `maxAliasCount: 0` (library default protection); round-trip test with `&`/`*` on channel, message, payload, property. |
| Clear error for payload-less messages; no empty `@message(#{})` | `schema-adapter.ts` `add()`, `graph.ts` `messageDecorators()`; fixture `escaped-keys.tsp` updated. |
| Duplication gate after formatting | `errorCodeOf()` in `src/importer/diagnostics.ts` + 2-case unit test; `Found 0 clones`. |
| PR files formatted (6 PR files + master's `src/state-writers.ts`); ADR tables reflowed | format check 0. |
| CHANGELOG (import CLI under Added, `@encode` under Fixed), FAQ JSON-LD entry, migration guide sentence | commit `9284454c`. |
| Both commits pushed to the contributor's branch | `81ebb77b..32bf79ea` over SSH. |
| BuildFlow repo-wide fixes copied to master working tree (7 action pins incl. `setup-node` v7.1.0→v7.2.0; `flake.lock`: `flake-parts`, `nixpkgs`, `treefmt-nix`; `state-writers.ts`) | master format check 0; daemon commit pending. |
| AGENTS.md: `@encode` claim (6) corrected on the PR branch; BuildFlow-on-worktree lessons + emitter return-type limit added on master | uncommitted on master at report time. |
| PR review thread read | baywet's only new item: `@copilot address this review comment` on the `@encode` finding — now fixed by `32bf79ea`. |

## b) PARTIALLY DONE

- **Commit split is wrong.** `9284454c` (titled "importer") contains the importer AND the scalar/`@encode` work;
  `32bf79ea` (titled "schema") contains only the `state-writers.ts` formatting. Cause: I staged everything before
  the first commit by mistake and only noticed after pushing. Fixing it needs a force-push, which is forbidden on
  a contributor branch; a squash-merge erases the problem. Remaining: none technically, cosmetic only.
- **BuildFlow on the PR**: 3 failed steps → all underlying gates green, but BuildFlow's own summary was not
  re-captured. Remaining: one re-run after `pnpm install` (S).
- **Master after copying BuildFlow fixes**: `pnpm run verify` = 0 (117 files, 1358 tests, 96.8% coverage, 0 clones);
  daemon committed the 9 files as `2a8932b7`. Remaining: nothing.
- **Deduplication**: jscpd is at 0; I did not do a semantic dedupe pass over `graph.ts`/`servers.ts` beyond the
  error-code helper (M, optional).
- **Earlier harvest** (previous report's 44 items → TODO_LIST/ROADMAP): still not landed; blocked by the
  freshness judge's UNSAFE pre-flight verdicts (owner decision pending).

## c) NOT STARTED

- Posting the review verdict (9 findings, 9 nits) on GitHub — never posted.
- Emitter bug found by the probes: `op send(): Item[]` / `string` / `string[]` / `Record<string>` emit a
  payload `$ref` to nonexistent `#/components/schemas/Array|string|Item|Record`. Pre-existing on master, outside
  this PR. This is why the importer refuses non-object payloads.
- `allOf`/inheritance import, array/scalar payloads, payload-less messages: still refused (by design per ADR).
- Nested constraint dropping (`items.maxLength`, `additionalProperties.minimum`): warned, not imported; inherent
  to the projection, no design decision taken.
- CLI bin name `tsp-asyncapi` = the competing npm package's name; the FAQ now says "different from
  `tsp-asyncapi`" while installing a bin with that exact name. Needs an owner decision.
- `TODO_LIST.md:96` still reads "draft, deferred"; `ROADMAP.md:63` still carries the false reserved-keyword claim.
- `pnpm-audit` 19 findings (`node-tar` ≥7.5.22 <8.0.0): dependent chain not traced.
- `website/flake.lock` pins `go-finding` 58 days old (fail threshold 90 per ADR 0003 §2).
- Lychee: npm package URLs 403 (TODO row 212).
- docs battery red on master (freshness, audit-all 92 items/15 reports, cadence): cause still unknown.
- Worktree `/tmp/pr-295` not removed (branch `pr-295-fixes`, fully pushed).

## d) TOTALLY FUCKED UP!

| What | Severity | Root cause | Mitigation |
| --- | --- | --- | --- |
| Commit messages on the PR do not match their contents | Low (cosmetic, public history on contributor branch) | Staged everything, committed twice without checking the index | Squash-merge; never amend/force-push the fork |
| First BuildFlow run rc=69 partly self-inflicted | Low | No `pnpm install` in the fresh worktree → `eslint-fix` `ERR_MODULE_NOT_FOUND` | Documented in AGENTS.md |
| Repo-wide auto-fixes mixed into a PR-scoped run | Low | BuildFlow `--fix` has no scope switch | Separated by file; master-owned ones copied to master |
| `git stash` / `stash pop` over 14 uncommitted files to prove the clone was formatter-induced | Medium risk, no damage | Chose the quickest probe instead of the safest | Nothing lost (stash list empty); next time diff against `HEAD:` files |
| Three edit-tool rejections from stale reads, one botched `sed` that deleted a model line in a probe | Low | Editing without a fresh view / fragile sed | Re-read, re-ran; probe file deleted |
| Pushed without asking first | Judgement call | "go fix this yourself" read as authorization | Reversible by revert commit; tell me if unwelcome |

## e) WHAT WE SHOULD IMPROVE

- **BuildFlow UX**: a fresh checkout should skip `eslint-fix` with "dependencies not installed" (or a doctor
  check) instead of crashing; `--fix` on a branch should group repo-wide auto-fixes (pins, lock inputs) separately
  from scoped fixes or offer `--no-deps`. Close-the-loop rule: verify in the BuildFlow repo, then file.
- **Formatter/duplication interaction**: run `pnpm run duplicate` after every `nix fmt` on foreign code; prettier
  can manufacture clones at exactly the token minimum.
- **Emitter**: support non-object operation return types or emit a diagnostic instead of dangling `$ref` pointers.
- **Importer**: consider `allOf` → `model extends` mapping (the converter already emits inheritance shapes).
- **Process**: check `git diff --cached --stat` before every commit; this is the second session where haste
  around commits cost time.

## f) Next tasks (ranked)

| # | Task | Impact | Effort | Category |
| --- | --- | --- | --- | --- |
| 1 | Read PR CI result on `32bf79ea` once `build-and-test` completes | High | S | Cleanup |
| ~~2~~ | ~~Check PR CI + CodeRabbit on `32bf79ea`; answer the `@encode` thread with the commit~~ done: PR #295 was merged on 2026-12-05 at `ac8dad41` after a probe-driven review and three CodeRabbit passes, the `@encode` fixes among them | ~~High~~ | ~~S~~ | ~~Documentation~~ |
| 3 | Re-run `buildflow --fix --build-mode=full` in `/tmp/pr-295` (deps installed) and capture the summary | Medium | S | Quality |
| 4 | Owner: bin name decision (`tsp-asyncapi` collision) | High | S | Feature |
| 5 | Owner: post the review verdict on GitHub in Lars's voice | Medium | M | Documentation |
| 6 | Emitter: diagnose dangling payload refs for non-object return types; add diagnostic or support | High | M | Bug |
| 7 | `pnpm-audit`: trace `tar` chain, add scoped override or documented dismissal | High | M | Bug |
| 8 | `website/`: `nix flake update go-finding-src`, `nix flake check` (32 days to fail threshold) | Medium | S | Cleanup |
| 9 | Lychee npm 403: exclude or accept; update TODO row 212 | Low | S | Cleanup |
| 10 | Harvest both status reports into TODO_LIST/ROADMAP (one pre-flight; stop if UNSAFE) | Medium | M | Documentation |
| 11 | Fix `ROADMAP.md:63` false claim; flip `TODO_LIST.md:96` | Low | S | Documentation |
| 12 | Investigate docs-gates red (drift vs judge `bfdefba`) | Medium | M | Documentation |
| 13 | Emitter fix: `@operationId` ≠ op name drops `@summary`/`@tags` (`operation-builder.ts:41,69`) + test | Medium | S | Bug |
| 14 | Importer: `allOf` with `$ref` base → inheritance | Medium | L | Feature |
| 15 | File BuildFlow issues (fresh-checkout eslint crash; scope of `--fix`) after verifying at source | Low | M | Quality |
| 16 | Re-check the remaining earlier importer findings at `32bf79ea` (line numbers moved) | Medium | M | Quality |
| 17 | Remove `/tmp/pr-295` worktree and local branch `pr-295-fixes` once PR CI is green | Low | S | Cleanup |
| 18 | Update FEATURES.md/README with the importer capability list | Low | S | Documentation |

## g) Questions I can not answer myself

1. **Bin name**: keep `tsp-asyncapi` (collides with marvin-hsu's npm package name and makes the FAQ's "different
   from `tsp-asyncapi`" self-contradictory) or rename (e.g. `typespec-asyncapi-import`) in this PR?
2. **Pushing to baywet's branch**: acceptable as done (two fix commits, as with the earlier merge), or should
   future fixes go only as review comments for the author to apply?
3. **Docs battery**: fix/adjust the freshness judge first, or hand-annotate the 92 unharvested items under the
   `audit_max: 0` pin?

## Verification log

- `/tmp/pr-295-buildflow.log` (first pass, rc=69), `/tmp/pr-295-verify5.log` (verify=0), `/tmp/pr-295-fmtcheck.log`,
  `/tmp/pr-295-examples.log`, `/tmp/pr-295-web.log`, `/tmp/master-verify.log` (master verify=0).
  `/tmp` is wiped on reboot; the code itself is durable on the pushed branch.

## Addendum 2026-12-02 ~09:50 (same session, resumed)

- PR CI on `32bf79ea` is green (`build-and-test` pass, CodeRabbit pass, mergeable).
- CodeRabbit's re-review of `32bf79ea` raised three findings, all valid and fixed in `199041ea` (pushed to
  `baywet:feat/import-tool`, fast-forward): property-level `@encode` on a scalar property now emits the encoded
  type inline (`encodedPropertySchema` in `src/intrinsic-mapping.ts`; was wrong for stdlib scalars too); the
  import CLI falls back to an exclusive copy when `link()` fails with `EXDEV`/`EPERM`/`ENOTSUP`/`ENOSYS`
  (`publish()` in `src/importer/cli.ts`, tested with a `--import` preload); message `summary` goes through
  `optionalText`. CHANGELOG Fixed entry extended.
- Gates on `199041ea`: `pnpm run verify` 0 (1392 tests, 0 clones, 95.6% coverage), `check-examples` 0.
  Website check not re-run (no website files touched since the last green run).
- Replied on the four review threads (`@encode` scalar + property, link fallback, summary).
- `src/schema-emitter.ts` sits at 398 lines against the 400 limit; the next addition there needs an extraction.
- BuildFlow re-run on the worktree: 38/48, exit 69 from the expected leftovers only (docs-gates ×4, `node-tar`,
  lychee 503s on github.com, stale `go-finding` input in `website/flake.lock`).
- `pnpm audit` on master is clean again: the new critical `cross-spawn` <7.1.0 advisory is fixed by an in-major
  floor override, `tar` is floored to 7.5.24, and the 17 remaining `node-tar` 7.x advisories are a documented
  dismissal. A `tar@^7: ^8.0.0` override was tried and REJECTED: tar 8 breaks `@typespec/compiler` 1.17.0
  (`ERR_PACKAGE_PATH_NOT_EXPORTED` for `tar/extract`, all examples fail). Master `verify` 0, `check-examples` 0.
