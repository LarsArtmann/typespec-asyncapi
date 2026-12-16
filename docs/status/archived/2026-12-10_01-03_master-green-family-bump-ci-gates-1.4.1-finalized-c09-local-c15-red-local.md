# Status Report: master green on origin with the family bump and two new CI jobs, 1.4.1 finalized and deployed, C09 finished locally, C15 half done and red in the local tree
> **Live remainder:** archived 2026-12-16. Every item of this report has a verdict or a living row; the lines below name each item that is still open and where the work lives now.
>
> - C07 release preflight: routed to TODO_LIST.md §Release, the "Release 1.5.0" row.
> - Row 10: tracked as GitHub issue #322, which also holds the 46 rows of the 02-27 report; they are not harvested.
> - Row 14: tracked as GitHub issue #322.
> - Row 15: routed to TODO_LIST.md §Release, the "Release 1.5.0" row.
> - Row 19: routed to TODO_LIST.md §Website QA & Brand Follow-ups, the "Bump `go-finding` to v1.15.1" row.
> - Row 20: routed to TODO_LIST.md §Release, the "Release 1.5.0" row.
> - Row 21: routed to TODO_LIST.md §Dependency & Toolchain Refresh, the "Re-attempt the reverted minor bumps as ONE verified pass" row.
> - Row 23: routed to TODO_LIST.md §Website QA & Brand Follow-ups, the "Package-manager tabs on install snippets" row.
> - Row 28: routed to TODO_LIST.md §Test-Suite Integrity, the "Type-mapping tests for enum arrays" row.
> - Row 29: routed to TODO_LIST.md §Test-Suite Integrity, the "Audit all `extractValue`/`refOrFallback` consumers for in-place" row.
> - Row 31: routed to TODO_LIST.md §Hygiene, the "Refresh ROADMAP to the current era" row.
> - Row 32: routed to TODO_LIST.md §Hygiene, the "Evaluate knip adoption" row.
> - Row 33: routed to TODO_LIST.md §Mixed-Emitter Ownership Track, §Hygiene and §Website QA & Brand Follow-ups, the "BuildFlow upstream handoff" row.
> - Row 35: routed to TODO_LIST.md §Upstream Adoption, the "Draft + post decision-forcing proposal on microsoft/typespec#2463" row.
> - Row 36: routed to TODO_LIST.md §Upstream Adoption, the "14-day response watch → D1 verdict" row.
> - Row 37: routed to ROADMAP.md §Themes, the "Owner decisions in one sitting" row.
> - Question 3: routed to ROADMAP.md §Themes, the "Owner decisions in one sitting" row.


**Written:** 2026-12-10 01:03 CET · Crush (glm-5.4), manager session of 2026-12-09
**HEAD:** local `2c7c1e3b` (five daemon commits ahead of origin), origin/master `48f4a99a`
**Origin CI at `48f4a99a`:** green, run 48421021913, all four jobs (`build-and-test`, `video-install`, `audit`, `format`)
**Plan:** `docs/planning/2026-12-06_05-37_SUPERB-post-1.4.0-correctness-first-and-backlog-drain.md`

**Note 2026-12-16, added at the harvest:** most of what this report calls open, red or local has moved since. The C09 and C15 changes are on master (`e6d20d32`, `7071132d`, `3c913605`), every issue it lists as open is closed except #322 and #323, and the owner decisions of 2026-12-11 answered its three questions except the peer range one: Z.ai is the only provider, the channel copy stays, and 1.5.0 may ship once code and CHANGELOG are green. Release 1.5.0 was tagged on 2026-12-15 (`d102abf2`) and is staged; the approval on npmjs.com, finalize and the website deploy are open.

## Scope line

This report covers the session that started on 2026-12-09 at 12:36 CET and ended at 01:03 on 2026-12-10. It reports only what this session did, what it left behind, and what it noticed on the way. Nothing in it was re-researched.

## Session timeline (CET)

<!-- check-rows:ledger -->
| Time | Event |
| ---- | ----- |
| 12:36 | Session start. origin/master `054efe31` red (six failing C08 tests), ci-alert issue #335 open |
| 12:45 | Two workers dispatched: C08 source fix, release-preflight script. Finalize-release for 1.4.1 dispatched (run 48294401229, success) |
| 13:15 | C08 source green except three wrong test expectations; a second worker corrected them (54 of 54 importer tests) |
| 14:46 | Full gate green; pushed `3d6ea26e`; CI run 48317116283 green; #335 and #316 closed |
| 14:55 | Website deployed (`nix run .#deploy-website`), verified live: the changelog page shows 1.4.1 |
| 15:05 to 16:09 | TypeSpec family bump (root, peers, website, six examples), tar override and dismissals removed, audit zero, three-argument discriminator call, full gate green, pushed `86f34208`; #309, #320, #321 closed |
| 16:10 to 16:40 | Four workers dispatched: CI jobs, C09, C16, C15; a fifth finished the `--version` prompt but never ran it |
| about 16:40 | All four workers died on the Z.ai five-hour limit (reset announced for 00:23:38) |
| 22:44 | Session resumed. The daemon had pushed four half-states: CI red (#337) |
| 22:55 to 23:35 | Repaired by hand: C16 finished, emitter options page completed (five options had been missing), formatted, full gate green, squashed and pushed `48f4a99a` |
| 23:40 to 00:30 | C09 done test-first by hand (four tests, three source files, three golden lines). C15 test written red; the source change was not applied when the output budget ran out |

## a) FULLY DONE

<!-- check-rows:ledger -->
| Item | Evidence |
| ---- | -------- |
| **C08 · #316 importer infers `type: object`** | Source `fcca1ae7` (`src/importer/schema-adapter.ts`, 397 lines), test expectations `d69eae1d`, page `import-cli.md` bullet "Types on named schemas" and the rejected-input row. Pushed in `3d6ea26e`, CI green. #316 closed |
| **Release trail for 1.4.1** | GitHub release v1.4.1 exists with the published tarball (finalize run 48294401229). Website deployed at 14:55; live changelog page shows "1.4.1 (npm, latest)" |
| **C06b · TypeSpec family bump** | Root manifest `fa47617d`: compiler `^1.18.1`, http, json-schema, openapi3 `^1.18.0`, rest, versioning `^0.88.0`, asset-emitter `^0.79.3`. Peer ranges `^1.18.0` / `^0.88.0`, `website/package.json`, six examples. Three-argument `getDiscriminatedUnionFromInheritance(ctx.program, model, discriminator)` in `86f34208`. Golden files and the hero fixture unchanged. Full gate green |
| **C05 part 2 · #320** | `"tar@^7"` override and all tar dismissals removed from `pnpm-workspace.yaml`; lockfile regenerated (`-  tar@^7: ^7.5.24` is the only lock change); `pnpm audit` prints "No known vulnerabilities found". #320 closed |
| **#321** | Closed: #308, #299, #334 merged earlier, job `video-install` in CI, #309 closed as superseded |
| **C07 · `scripts/release-preflight.ts`** | 389 lines, written by a worker (`c4f3a823`): clean tree, master equals origin, TypeScript 6.0.3 in both manifests, tag absent, lockfile in sync, audit, `website/video` install, verify, examples, website check, open dependency PRs as warnings. oxlint clean, zero clones |
| **C07 · CI gates** | `.github/workflows/ci.yml` `f297249b`: job `audit` (`pnpm audit`, no install) and job `format` (`nix build .#checks.x86_64-linux.format --no-eval-cache --no-link`, nix-installer-action v23 pinned by SHA). Both green on `48f4a99a`; the format job caught real unformatted files on `5b30e9bf` |
| **C16 · #315 `info.description`** | `src/document-builder.ts` falls back to `getDoc` of the first service namespace; option wins. Four tests in `test/compliance/info-description.test.ts`. Pushed in `48f4a99a`. **Issue still open** |
| **Emitter options page** | The generated page listed 7 of 12 options (the five `InfoOptionalFields` were ignored by the generator). `scripts/generate-references.ts` now merges them; lock test extended. Pushed in `48f4a99a` |
| **C07.4 lockfile versus manifest** | No code needed: pnpm 12.9.0 `pnpm install --frozen-lockfile` already exits 1 on a stale resolution, and CI installs with it |
| **Open issue hygiene** | #335 and #337 auto-closed by green CI runs |

## b) PARTIALLY DONE

| Item | State | What is missing |
| ---- | ----- | --------------- |
| ~~**C09 · #317 no fabricated text**~~ done — pushed with `e6d20d32` (2026-12-10, the 21-10 report); #317 is closed (2026-12-12) and its entry is in the 1.5.0 section of `CHANGELOG.md` | ~~Done and green LOCALLY, not pushed: source `1da8f0c5` (`src/state-writers.ts`, `src/decorator-helpers.ts`, `src/builders/server-builder.ts`), test `test/compliance/no-fabricated-text.test.ts` (`ec188024`, four cases), three golden lines removed (`b0d03ee0`). Subset run: 108 files, 1126 tests, all pass~~ | ~~Full gate, push, close #317. `Server variable: <name>` in `src/builders/server-builder.ts:22` is a similar default and was not touched~~ |
| ~~**C15 · #314 visibility warning**~~ done — the source is on master since `7071132d` and `c89dc9be` (2026-12-10), the clone fix at `3c913605`; #314 is closed | ~~Test written and red: `test/compliance/visibility-unmapped.test.ts` (`2c7c1e3b`), two of four cases fail~~ | ~~The source: diagnostic code `unmapped-visibility` in `src/lib.ts`, the report in `src/constraint-mapper.ts` (`applyConstraints`, lines 162 to 174, through `reportProgramDiagnostic` from `src/schema-ref.ts`), `test/unit/diagnostic-count.test.ts`, `pnpm run references:generate`, the mapping table in `website/src/content/docs/guides/schemas.md`. **The local tree is red right now**~~ |
| ~~**C12 · #324 `--version`**~~ done at `baad475a` | ~~Prompt written, worker died before any edit~~ | ~~All of it~~ |
| **C07 release preflight** **→ routed to TODO_LIST.md §Release, the "Release 1.5.0" row: the script exists since `c4f3a823`, the release contract in AGENTS.md names it since `6f33b2b4`, and whether it ran before the `v1.5.0` tag is not recorded (read 2026-12-16)** | Script exists; the only real run stopped at step 2 (local ahead of origin) | One real run on a synced tree; add the script to the AGENTS.md release checklist |
| ~~**C11 harvest**~~ done 2026-12-16: the section f rows of this report and of the 21-10 and 2026-12-12 reports each have a verdict or a living row in `TODO_LIST.md` or `ROADMAP.md`; the 02-27 report is not harvested | ~~Nothing harvested~~ | ~~`TODO_LIST.md` and `ROADMAP.md` do not know about anything done since 2026-12-05~~ |
| ~~**AGENTS.md**~~ done at `d2881ee5`, `6f33b2b4`, `60c44994`, `3b246e15`, `8a4629ca`, `3039a708`, `fb44ca50` (2026-12-12) | ~~Unchanged all session, now wrong in many places (see e)~~ | ~~Release state, deploy workflow, pnpm version, audit note, family versions, diagnostic count, fabricated text, importer type rule~~ |

## c) NOT STARTED

- CHANGELOG.md entries for: importer type inference, the `info.description` fallback, no fabricated text, the compiler peer range `^1.18.0`, the emitter options page, the preflight script, the CI jobs.
- `website/src/content/docs/changelog.md` and `faq.mdx` for 1.5.0; version bump; release 1.5.0.
- C10 · #326 seven documentation gaps; the website changelog page still says "Diagnostics 40 codes" (real count 42).
- C12 · #329 CLI polish; C13 · #322 docs-gates and archive loop; #332 parameters as messages.
- C14 · #313, C17 · #319 and #328, C18 · #327, C19 · #318, C20 · #323.
- C21 to C37 (website QA, deploy checks, test-suite integrity, toolchain guards, bumps, doc refresh, hygiene, cross-repo, upstream adoption, owner decisions).
- Annotating the "17 tar dismissals" error in the 02-27 report (it was 16 plus the minimatch one).

## d) TOTALLY FUCKED UP!

1. **The Z.ai limit is a single point of failure.** Four workers died mid-task at about 16:40; this session stood still about six hours. The same happened on 2026-12-05 and on 2026-12-08. There is still no approved fallback.
2. **Four test-first workers ran in the main tree at the same time.** When they died, the daemon pushed their half-states: a red C16 test reached origin and kept CI red for about an hour (#337). The same trap caught me later: the red C15 test is committed in the local tree (not pushed).
3. **AGENTS.md is the memory of this project and it is stale in at least nine places:** 1.4.1 "waits for Lars's approval"; "there is no CI deploy workflow" (`deploy-website.yml` exists, dispatch-only, a draft that needs the `FIREBASE_SERVICE_ACCOUNT` secret); "pnpm 11" (it is 12.9.0); the audit note still describes the tar dismissals; the family is still at 1.17.0 / 0.87.0; "Total 42 codes" (43 once C15 lands); "a server without a description gets `Server for <namespace>`"; line 80 states the old importer rule that a nested schema without `type` becomes `unknown`; the 16 tar dismissals are gone.
4. **The docs-gates battery is red in four gates:** freshness (9 unharvested items in the newest report), audit-all (155 unharvested open items across 22 unarchived reports), annotate (two "space stripped around inline code" findings in the 12-02 09-22 and 12-04 17-46 reports), cadence (23 unarchived reports, oldest 35 days). Routing, stub, citations, stamps, vocabulary and agents pass. Numbers are from a run at about 15:00 on 2026-12-09.
5. **No CHANGELOG entry was written for any change since 1.4.1.** Six shippable changes are undocumented.

## e) WHAT WE SHOULD IMPROVE!

### What I forgot

- To update CHANGELOG.md, FEATURES.md and AGENTS.md as each item landed. I deferred all three to a "later pass" that never came.
- To close #315 after pushing C16.
- To look at the regenerated realworld golden: `bun run scripts/regenerate-golden.ts` rewrote `test/realworld/golden/livesession-xyd.json` with 230 insertions and 48 deletions that are formatting only (the script prints expanded arrays, the committed file is prettier-formatted). It is committed locally as `367e2ad2`. One `nix fmt` should turn it back; if it does not, revert that one file.
- That the 02-27 report's dismissal count still needs its annotation.

### What I could have done better

- `gh issue close 316 --comment-file` failed with "unknown flag"; I piped the output through `tail -1` and only noticed because the issue list still showed 316, 320 and 321 open. The flag is `--comment "$(cat file)"`. Never hide command output that decides success.
- I told workers to write red tests straight into the tree. With a daemon that commits and pushes within minutes, red work belongs under `.cache/probes/` or in a scratch worktree under `~/.cache/worktrees/`.
- The nix format check failed with "files do not change during evaluation" while workers were editing. It needs a quiet tree.
- I assumed the generated emitter options page was complete because `references:check` was green. The check compares the page with the generator, not the generator with the truth.

### What could still be improved

- `scripts/regenerate-golden.ts` should write prettier-formatted JSON, or the realworld test should compare parsed JSON, so a regeneration is never a 278-line churn.
- The new `format` CI job takes a full nix evaluation on every push; watch its duration before adding more nix jobs.
- The release-preflight script stops at the first failure only; a "report all" mode would save a release afternoon.
- `pnpm` 12.28.0 is available (12.9.0 in use); a `packageManager` pin is C29 material.

## f) Things to get done next (ranked by impact)

| # | Task | Size | Tier | Value |
| - | ---- | ---- | ---- | ----- |
| ~~1~~ | ~~Apply the C15 source change (diagnostic, report, count test, references, schema guide), full gate, push together with C09, close #314 and #317~~ done — the C15 source reached master with `7071132d` and `c89dc9be` (2026-12-10) and the clone fix at `3c913605`; the 21-10 and 2026-12-12 reports record the green gate and the push, and #314 and #317 are closed | ~~S~~ | ~~High~~ | ~~Correctness~~ |
| ~~2~~ | ~~Close #315 with a one-line comment~~ done — CLOSED on GitHub since 2026-12-12 02:45 UTC, with a closing comment (#315) | ~~XS~~ | ~~High~~ | ~~Hygiene~~ |
| ~~3~~ | ~~CHANGELOG.md: Unreleased entries for the importer type inference, `info.description`, no fabricated text, peer range `^1.18.0`, options page, preflight, CI jobs~~ done — the entries stand in the 1.5.0 section of `CHANGELOG.md` on master, read 2026-12-16: the importer type inference, the info.description fallback, the texts nobody wrote, the peer range 1.18, the emitter options page, the preflight script and the CI jobs | ~~S~~ | ~~High~~ | ~~Release~~ |
| ~~4~~ | ~~AGENTS.md correction pass: the nine false claims listed in d)3, the preflight script in the release checklist, the worker rule (red work stays outside the tree)~~ done at `d2881ee5`, `6f33b2b4`, `60c44994`, `3b246e15`, `8a4629ca`, `3039a708`, `fb44ca50` | ~~S~~ | ~~High~~ | ~~Memory~~ |
| ~~5~~ | ~~C12 · #324 `--version`: `src/importer/cli.ts`, Options table row, `test/importer/cli.test.ts`~~ done at `baad475a` | ~~S~~ | ~~Medium~~ | ~~CLI~~ |
| ~~6~~ | ~~C12 · #329: `normalized-value` warning for a rewritten `--namespace`; one sentence each for `ENOENT`, `EISDIR`, `EACCES`; no raw bytes in the YAML error~~ done at `e4e7f884`, `54d719cc`, `9d365653` | ~~S~~ | ~~Medium~~ | ~~CLI~~ |
| ~~7~~ | ~~`#332` parameters as messages: decide the rule (parameters are the operation's messages, the return type is the reply), tests, quick start and README~~ done at `1a2950c1`, `12b5a783`, `67e6a756` | ~~M~~ | ~~High~~ | ~~Correctness~~ |
| ~~8~~ | ~~C14 · #313: stop copying operation documentation onto the channel, regression test, remove the importer warning; needs the answer to question 2~~ **Won't implement — decision 3 of 2026-12-11 keeps the copy; the behaviour is locked by `test/compliance/doc-propagation.test.ts` and stated in the decorators guide at `e3a31842`, and #313 is closed as not planned.** | ~~M~~ | ~~Medium~~ | ~~Honesty~~ |
| ~~9~~ | ~~`nix fmt` and check whether the realworld golden churn disappears; if not, revert that one file~~ done — the 21-10 report records that `nix fmt` turned the realworld golden file back and that its diff against `48f4a99a` is empty (commits `70f7d3c8`, `9a5610b5`, `1f488262`) | ~~XS~~ | ~~Medium~~ | ~~Hygiene~~ |
| 10 | Harvest into `TODO_LIST.md` and `ROADMAP.md`: every C-task done, the nine §f items of the 02-27 report and the nine of this report **→ the C-tasks and the section f rows of the 01-03, 21-10 and 2026-12-12 reports are harvested (2026-12-15 and 2026-12-16); the 46 rows of the 02-27 report still have no verdict and wait for their own round under issue #322** <!-- fresh:skip: the 02-27 report is tracked under GitHub issue #322, open --> | S | Medium | Docs |
| ~~11~~ | ~~Annotate the "17 tar dismissals" error in the 02-27 report (16 plus minimatch)~~ done at `8b5efee5` | ~~XS~~ | ~~Low~~ | ~~Docs~~ |
| ~~12~~ | ~~C10 · #326: FAQ converter note and comparison answer; `docs/DOMAIN_LANGUAGE.md` importer terms; ADR 0003 status; nullable `@encode` note; FEATURES.md indexer rule; date-stamped comparison tables; README heading "30 Decorators" to 32~~ done at `203347dc`, `2d10148e`, `8fdc2232`, `35187c87`, `fb627447`, `3c779a35`, `7d245ce0`, `b4732e3a`, `4753aa61` | ~~S each~~ | ~~Medium~~ | ~~Docs~~ |
| ~~13~~ | ~~Website changelog page: "Diagnostics 40 codes" is hardcoded and wrong (42 today)~~ done at `67e6a756` | ~~XS~~ | ~~Low~~ | ~~Docs~~ |
| 14 | C13 · #322: fix the two spacing findings, then one report per worker: annotate, `check-rows --strict`, banner, `git mv`, manifest row, README table **→ tracked as issue #322, which is open; the harvest runs one bounded round at a time, and this report was harvested on 2026-12-16** <!-- fresh:skip: tracked as GitHub issue #322, open --> | M × 23 | Medium | Docs |
| 15 | One real `pnpm run release:preflight` on a synced tree **→ routed to TODO_LIST.md §Release, the "Release 1.5.0" row: the script has existed since `c4f3a823`, and whether it ran before the `v1.5.0` tag is not recorded** | XS | Medium | Release |
| ~~16~~ | ~~C17 · #319 and #328: `@channel(address, id)` from the importer, same-address channels, split `schema-adapter.ts` and `graph.ts`~~ done at `68246deb`, `a29bb2eb`, `b2d4bdd8` | ~~M~~ | ~~Medium~~ | ~~Importer~~ |
| ~~17~~ | ~~C18 · #327: `examples/imported-spec/` wired into `check-examples`~~ done at `1810b4d9` | ~~S~~ | ~~Low~~ | ~~Adoption~~ |
| ~~18~~ | ~~C19 · #318: RFC for messages that share one payload model~~ done at `e10954b7`, `d62771ca` | ~~M~~ | ~~Low~~ | ~~Modelling~~ |
| 19 | C20 · #323: bump `go-finding-src` in `md-go-validator`, then `nix flake update md-go-validator` **→ routed to TODO_LIST.md §Website QA & Brand Follow-ups, the "Bump `go-finding` to v1.15.1" row: issue #323 is open and needs the owner** | S | Low | Website |
| 20 | Version bump to 1.5.0, website changelog and FAQ, tag, stage, approval, finalize, deploy **→ routed to TODO_LIST.md §Release, the "Release 1.5.0" row: `v1.5.0` is tagged on `d102abf2` and staged; the approval on npmjs.com, finalize and the website deploy are open** | M | High | Release |
| 21 | Dependabot: confirm a new grouped PR replaces #309 for eslint, oxlint, typescript-eslint, starlight, sharp; deliberate bump pass (C30.1) **→ routed to TODO_LIST.md §Dependency & Toolchain Refresh, the "Re-attempt the reverted minor bumps as ONE verified pass" row: the grouped pull request exists (#348, opened 2026-12-14, still open) and the deliberate bump pass is still open** | S | Low | Toolchain |
| ~~22~~ | ~~C21 website QA A (`.ico` fallback, manifest, `og.png`, llms anchor noise)~~ done — the manifest id and scope are on master since `5d110d13`, the compressed social image at `19a5cec9`, the LLM anchor fix at `15500b1a` and `f65a3c22`; the `.ico` fallback was decided against on 2026-12-14, evergreen browsers only | ~~S × 7~~ | ~~Low~~ | ~~Site~~ |
| 23 | C22 website QA B (package-manager tabs, copy page, JSON-LD, visual QA) **→ routed to TODO_LIST.md §Website QA & Brand Follow-ups, the "Package-manager tabs on install snippets" row, next to the copy page, JSON-LD, visual QA and playground browser rows** | S × 8 | Low | Site |
| ~~24~~ | ~~C23 Lighthouse budgets to measured scores~~ done at `3b2f66f7`, `b110324e` | ~~S~~ | ~~Low~~ | ~~Site~~ |
| ~~25~~ | ~~C24 `scripts/check-live-headers.mjs` as the last deploy step~~ done at `90097a11` | ~~S~~ | ~~Low~~ | ~~Deploy~~ |
| ~~26~~ | ~~C25 hero contract tests~~ done at `dd83b681`, `37cabf52` | ~~S~~ | ~~Low~~ | ~~Landing~~ |
| ~~27~~ | ~~C26 test-suite A: negative proof for P7 and P8, golden locks for unknown and nullable unions~~ done — the negative proofs for P7 and P8, the order assertion and the golden locks for unknown and nullable unions landed at `0b189d64` (2026-12-14); the coverage trend note was decided against as a standing task, the gate prints the average on every run | ~~S × 6~~ | ~~Low~~ | ~~Tests~~ |
| 28 | C27 test-suite B: `Status[]`, `Map<T>`, `Set<T>`, `./shared` end-to-end, parameter generators (TODO:405 remainder) **→ routed to TODO_LIST.md §Test-Suite Integrity, the "Type-mapping tests for enum arrays" row; landed on master are the shared entry test at `422cf662`, the http-route fallback at `acb47fd8` and the both-emitters check at `ee8f816f`** | S × 9 | Low | Tests |
| 29 | C28 mutation audit, exit-zero flake, numeric `info.version` probe **→ routed to TODO_LIST.md §Test-Suite Integrity, the "Audit all `extractValue`/`refOrFallback` consumers for in-place" row; the exit-zero flake row was decided as NOT-DO pending evidence, and the numeric `info.version` probe has its own row** | S × 3 | Low | Tests |
| ~~30~~ | ~~C29 toolchain guards: `packageManager` pin, retire `tsx`, `minimumReleaseAgeExclude` tripwire~~ done at `afa08d28`, `7ad9242d` | ~~S × 5~~ | ~~Low~~ | ~~Toolchain~~ |
| 31 | C31 documentation refresh: ROADMAP to the 1.4 era, CONTRIBUTING, derived counts **→ routed to TODO_LIST.md §Hygiene, the "Refresh ROADMAP to the current era" row, next to the CONTRIBUTING refresh and the typed test counts rows; the Current State of the roadmap was refreshed with the 1.5.0 release documents at `8cd17567`** | S × 6 | Low | Contributors |
| 32 | C32 hygiene sweeps: lychee, knip, nix-checker, gitleaks, codespell, markdownlint **→ routed to TODO_LIST.md §Hygiene, the "Evaluate knip adoption" row, next to the nix-checker row; the lychee triage and the gitleaks, codespell and markdownlint sweep landed at `1a2fbc11`** | S × 4 | Low | Repo |
| 33 | C33 cross-repository items (BuildFlow upstream, crush-config lessons, SKILLS items) **→ routed to TODO_LIST.md §Mixed-Emitter Ownership Track, §Hygiene and §Website QA & Brand Follow-ups, the "BuildFlow upstream handoff" row and its eight sibling rows** | S × 6 | Low | Fleet |
| ~~34~~ | ~~C34 baseline evidence against `tsp-asyncapi`~~ done at `612c1f96` | ~~M~~ | ~~Low~~ | ~~Ecosystem~~ |
| 35 | C35 proposal on microsoft/typespec#2463 **→ routed to TODO_LIST.md §Upstream Adoption, the "Draft + post decision-forcing proposal on microsoft/typespec#2463" row** | S | Low | Ecosystem |
| 36 | C36 response watch, demo spec, typespec.io listing **→ routed to TODO_LIST.md §Upstream Adoption, the "14-day response watch → D1 verdict" row, next to the killer demo spec and the typespec.io listing rows** | M | Low | Ecosystem |
| 37 | C37 owner decisions in one sitting **→ routed to ROADMAP.md §Themes, the "Owner decisions in one sitting" row** | S | Direction | Owner |

## g) Questions I can not answer myself

1. ~~**Fallback provider.** When Z.ai returns its five-hour limit (three times in five days now), which provider and model may workers use, which may I use, and is there a budget ceiling? Until answered, the queue stops for hours every time.~~ done — settled on 2026-12-11 by decision 5: Z.ai only
2. ~~**Channel documentation (C14 · #313).** Removing the implicit copy leaves the emitter unable to document a channel at all. May I add three decorators on the operation that declares the channel, `@channelDoc("...")`, `@channelSummary("...")` and `@channelTags([...])`, mirroring the core `@doc`, `@summary` and `@tags`, with an error when two operations declare different values for one channel? Or should the implicit copy stay?~~ done — settled on 2026-12-11 by decision 3: the copy stays, it is stated in the decorators guide at `e3a31842`, and #313 is closed as not planned
3. **Release 1.5.0.** The plan lets 1.5.0 wait for a green docs-gates battery (23 reports to annotate and archive). May 1.5.0 ship as soon as the code items are green, with the archive loop continuing after? And do you accept the narrowed compiler peer range `^1.18.0` in a minor release? **→ routed to ROADMAP.md §Themes, the "Owner decisions in one sitting" row: the first part is settled by decision 4 of 2026-12-11 (1.5.0 ships once code and CHANGELOG are green); whether the owner accepts the narrowed compiler peer range is not answered**

## State to hand over

- **origin/master `48f4a99a`:** green, CI run 48421021913, all four jobs.
- **Local master `2c7c1e3b`:** five daemon commits ahead, tree clean, **two failing tests** in `test/compliance/visibility-unmapped.test.ts` (the source change is missing). Do not push before the C15 source lands or the red test is moved under `.cache/probes/`.
- **Unpushed and green:** C09 (source, test, three golden lines). **Unpushed and unreviewed:** the realworld golden churn `367e2ad2`.
- **Open issues:** #313, #314, #315 (fixed, awaiting close), #317 (fixed locally), #318, #319, #322, #323, #324, #326, #327, #328, #329, #332. No open pull requests.
- **Z.ai:** the limit reset at 00:23:38 on 2026-12-10; workers are available again.
- **Scratch:** `.cache/probes/` holds `full-gate.sh` (verify, examples, website; logs in `gate/`), `docs-gates-run.txt` (the battery output with all 155 items), `deploy-website.log`, the close comments and `nix-format-check.log`.
