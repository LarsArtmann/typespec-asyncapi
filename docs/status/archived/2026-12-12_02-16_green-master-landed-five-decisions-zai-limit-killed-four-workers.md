# Status Report: master is green again (four gated commits landed), the owner decided five open questions, and the Z.ai usage limit killed four of five worker items
> **Live remainder:** archived 2026-12-16. Every item of this report has a verdict or a living row; the lines below name each item that is still open and where the work lives now.
>
> - Row 7: routed to ROADMAP.md §Themes, the "Owner decisions in one sitting" row.
> - Row 18: routed to TODO_LIST.md §Release, the "Release 1.5.0" row.
> - Row 19: routed to TODO_LIST.md §Release, the "Release 1.5.0" row.
> - Row 20: tracked as GitHub issue #322.
> - Row 21: routed to TODO_LIST.md §Tooling / Environment, the "Remove the finished scratch worktrees" row.
> - Row 25: routed to TODO_LIST.md §Website QA & Brand Follow-ups, the "Bump `go-finding` to v1.15.1" row.
> - Row 26: routed to TODO_LIST.md §Tooling / Environment, the "Drift guard for the generated website statistics" row.
> - Row 29: routed to TODO_LIST.md §Website QA & Brand Follow-ups, the "Package-manager tabs on install snippets" row.
> - Row 34: routed to TODO_LIST.md §Test-Suite Integrity, the "Type-mapping tests for enum arrays" row.
> - Row 35: routed to TODO_LIST.md §Test-Suite Integrity, the "Audit all `extractValue`/`refOrFallback` consumers for in-place" row.
> - Row 37: routed to TODO_LIST.md §Dependency & Toolchain Refresh: the "Track typescript-eslint#10940" row.
> - Row 38: routed to TODO_LIST.md §Hygiene, the "Refresh ROADMAP to the current era" row.
> - Row 39: routed to TODO_LIST.md §Hygiene, the "Evaluate knip adoption" row.
> - Row 40: routed to TODO_LIST.md §Mixed-Emitter Ownership Track, §Hygiene and §Website QA & Brand Follow-ups, the "BuildFlow upstream handoff" row.
> - Row 42: routed to TODO_LIST.md §Upstream Adoption, the "Draft + post decision-forcing proposal on microsoft/typespec#2463" row.
> - Row 43: routed to TODO_LIST.md §Upstream Adoption, the "14-day response watch → D1 verdict" row.
> - Row 44: routed to ROADMAP.md §Themes, the "Owner decisions in one sitting" row.
> - Question 1: routed to ROADMAP.md §Themes, the "Owner decisions in one sitting" row.


**Written:** 2026-12-12 02:16 CET · Crush (glm-5.4), manager session of 2026-12-11 03:20 to 2026-12-12 02:16
**HEAD:** origin/master `f4baf6f6`, pushed at about 02:10 CET. Four real commits on top of the daemon history (which stays, see decision 1)
**Origin CI at `f4baf6f6`:** GREEN, run 48911175407. `format`, `build-and-test`, `audit` and `video-install` all passed. Alert issue #338 closed itself at 02:14 CET. Master had been red since 2026-12-09 17:39 UTC except for `48f4a99a`
**Plan:** `docs/planning/2026-12-06_05-37_SUPERB-post-1.4.0-correctness-first-and-backlog-drain.md`

**Note 2026-12-15, added at the harvest:** three statements below are out of date. Every issue this report lists as open is closed now except #322 and #323, including the importer half of #318 (`d62771ca`). The scratch worktrees `tsa-csswhat`, `tsa-c12`, `tsa-changelog` and `tsa-332` no longer exist, and `tsa-agents-probe` is a directory there that `git worktree list` does not know. Release 1.5.0 is still not cut.

**Note 2026-12-16:** the release moved after the note above was written. `v1.5.0` is tagged on `d102abf2` (2026-12-15) and release run 49629483875 staged the package; the owner approval on npmjs.com, finalize and the website deploy are open, so rows 18 and 19 keep their arrow.

## Scope line

This report covers one manager session. It reports what the session did, what it left behind and what it noticed on the way. Nothing else was re-researched. The docs-gates battery was run once, read-only, and not acted upon.

## Owner decisions of 2026-12-11 (given through the question tool; binding until changed)

<!-- check-rows:ledger -->
| # | Question | Decision |
| - | -------- | -------- |
| 1 | Replace the red daemon commits on origin with clean commits? | **Keep the split history.** No force push |
| 2 | What do operation parameters mean? (#332) | **Parameters are messages.** Model-typed parameters are the operation's messages in order; the return type is the reply; a scalar parameter that names an address placeholder stays a channel parameter |
| 3 | How does a channel get its own documentation? (#313) | **Keep the implicit copy** of an operation's doc, summary and tags onto its channel, and keep a Discussion open so that anyone who wants explicit channel decorators can plead the case |
| 4 | When may 1.5.0 ship? | **When code and CHANGELOG are green**, before the docs-gates battery is green |
| 5 | Fallback provider when Z.ai workers fail? | **Z.ai only.** The manager runs on Z.ai too; by the time a failure is noticed the limit is usually back |

## Session timeline (CET, 2026-12-11 unless noted)

<!-- check-rows:ledger -->
| Time | Event |
| ---- | ----- |
| 03:20 | Session start. origin `6192c7f3`, CI red. `flake.lock` (nixpkgs and treefmt-nix bumps) sits uncommitted in the main tree; the daemon commits it at 03:21 as `02c1eef8` |
| 03:20 to 03:57 | Integration worktree `~/.cache/worktrees/tsa-int` created. The jscpd clone in `src/constraint-mapper.ts` fixed there: the reports of one decorator application are computed first and emitted from one call. 0 clones, build clean, 73 targeted tests pass |
| 04:00 to 04:15 | Four worker worktrees created and four Z.ai workers dispatched: css-what override (flash), `--version` (#324), AGENTS.md corrections, CHANGELOG entries (glm-5.4) |
| 04:15 | Five questions put to the owner; answers above |
| 04:20 to 04:40 | docs-gates battery run on master, read-only: four gates red (numbers in b) |
| 07:08 | `--version` worker done: commit `df32743b`, 55 importer tests, lint and typecheck clean |
| 07:20 | #332 worker dispatched with the decided rule (glm-5.4, max reasoning) |
| 07:27 | css-what worker done: commit `2e5e6b40`, audit clean, svgo output byte-identical, website gate green. Follow-up item (the `audit.ignore` move) sent to the same worker |
| 07:55 to 08:01 | Full gate in the integration worktree: verify, examples, website check, format, audit, all green |
| after 08:00 | The Z.ai five-hour usage limit (reset 2026-12-11 17:30:02) ends the four running workers: the `audit.ignore` follow-up, AGENTS.md, CHANGELOG and #332. None left a commit or an uncommitted edit |
| 12-12 02:09 | Status report requested. The gated state is landed first: master fast-forwarded to `f4baf6f6` and pushed |
| 12-12 02:14 | CI green on `f4baf6f6`; #338 closed itself |

## a) FULLY DONE

<!-- check-rows:ledger -->
| Item | Evidence |
| ---- | -------- |
| **Green master** | origin/master `f4baf6f6`, CI run 48911175407 green in all four jobs, #338 closed. Commits: `3c913605` (clone fix), `baad475a` (`--version`), `8fb99306` (css-what 8.1.0), `f4baf6f6` (regenerated `stats.ts`) |
| **C15 clone** | `pnpm run duplicate` prints `Found 0 clones.`; the 15 visibility tests and the diagnostic count test pass |
| **css-what advisories** | `pnpm audit` prints `No known vulnerabilities found`. Lockfile has css-what 8.1.0 only. The worker proved svgo output byte-identical before and after (svgo 4.1.0, css-select 6.0.0) and the website gate passed |
| **Full gate before landing** | In the integration worktree: 1501 tests in 135 files, coverage gate passed (59 files, 95.9 percent average), 0 clones, lint clean, 15 examples compiled and validated, website check passed (24 pages, 911 links, CSP valid), `nix fmt` 0 changed |
| **#324 `--version`** | On master. Prints the package version and exits 0; works from `dist/` and from the packed layout (the worker extracted the tarball and ran it). Reference page and drift test updated. Issue still open |
| **Landing protocol** | Everything was built and gated in a worktree under `~/.cache/worktrees/`; master moved by one fast-forward; the daemon had nothing to commit. No red state was pushed by this session |
| **Five owner decisions** | Recorded above |
| **docs-gates matrix (read-only)** | freshness FAIL (8 unharvested items of the 21-10 report), audit-all FAIL (178 unharvested items across 118 reports against the pinned `audit_max: 0`), annotate FAIL (2 spacing findings in the 12-02 09-22 and 12-04 17-46 reports), cadence FAIL (25 unarchived reports, oldest 37 days). routing, stub, citations, stamps, vocabulary, agents PASS. Log: `.cache/probes/gate/docs-gates-2026-12-11.log` in the main tree |

## b) PARTIALLY DONE

| Item | State | What is missing |
| ---- | ----- | --------------- |
| ~~**C15 · #314**~~ done — #314 is closed (2026-12-12; the closing comment names `7071132d` and `c89dc9be`) and the entry is in the 1.5.0 section of `CHANGELOG.md` | ~~Code, 15 tests and docs are on a green master~~ | ~~Issue open. CHANGELOG entry missing~~ |
| ~~**C09 · #317, C16 · #315**~~ done — #317 and #315 are closed (2026-12-12) and both entries are in the 1.5.0 section of `CHANGELOG.md` | ~~Fixed and on a green master~~ | ~~Issues open. CHANGELOG entries missing~~ |
| ~~**C12 · #324 and #329**~~ done — #329 landed at `e4e7f884`, `54d719cc` and `9d365653` and is closed; the entries for #324 and #329 are in the 1.5.0 section of `CHANGELOG.md` | ~~#324 done and on master~~ | ~~#329 not started (the follow-up was never sent because no worker slot freed up before the limit hit). CHANGELOG entry for #324 missing~~ |
| ~~**audit config**~~ done at `ae3ce959` (2026-12-12, the dismissal moved to the audit ignore list of `pnpm-workspace.yaml`) | ~~css-what override landed~~ | ~~The move from `auditConfig.ignoreGhsas` to `audit.ignore` died with the worker. pnpm 12.9.0 still warns in every CI run~~ |
| ~~**AGENTS.md**~~ done at `d2881ee5`, `6f33b2b4`, `60c44994`, `3b246e15`, `8a4629ca`, `3039a708` and `fb44ca50` (2026-12-12); the release contract in `AGENTS.md` names the preflight script | ~~Unchanged this session~~ | ~~The correction pass (nine stale claims, preflight script, daemon rule, css-what and `audit.ignore` notes) died with the worker~~ |
| ~~**CHANGELOG.md**~~ done — the entries are in the 1.5.0 section of `CHANGELOG.md` on master (read 2026-12-16) | ~~Unchanged this session~~ | ~~`[Unreleased]` entries for ten changes: the eight of the 21-10 report plus `--version` and the css-what override. The worker died before committing~~ |
| ~~**#332**~~ done at `1a2950c1`, `12b5a783` and `67e6a756` (2026-12-12 and 2026-12-13); #332 is closed | ~~Rule decided by the owner; a full worker prompt was written~~ | ~~No code, no tests. The worker died. Not started in the tree~~ |
| ~~**C14 · #313**~~ done — settled by decision 3 of 2026-12-11: the copy stays, the decorators guide states it at `e3a31842`, #313 is closed (not planned), and the question of decision 3 is routed to ROADMAP §7 | ~~Decision taken (keep the copy)~~ | ~~Nothing executed: the behaviour is already locked by `test/compliance/doc-propagation.test.ts`; the docs do not state the copy, the issue is open, and no Discussion exists because Discussions are switched off on the repository (`hasDiscussionsEnabled: false`)~~ |

## c) NOT STARTED

- Closing #314, #317, #315, #324 with comments.
- #329: a `normalized-value` warning for a rewritten `--namespace`, one sentence each for `ENOENT`, `EISDIR` and `EACCES`, no raw bytes in the YAML error.
- C10 · #326 (seven documentation gaps), C11 harvest, the annotation of the 02-27 report, C13 · #322 (docs-gates and the archive loop, 25 reports).
- Release 1.5.0 (allowed as soon as code and CHANGELOG are green, decision 4).
- C17 to C37. The #332 follow-up found below (fabricated channel parameter descriptions).

## d) TOTALLY FUCKED UP!

1. **Four of five worker items died with the Z.ai usage limit and left nothing behind.** AGENTS.md, CHANGELOG, #332 and the `audit.ignore` move have to be dispatched again from zero.
2. **I burned the shared quota on purpose.** Four GLM-5.4 workers at high or max reasoning ran in parallel on one five-hour quota, together with this manager session. The quota lasted about four hours.
3. **`website/src/data/stats.ts` was stale for days** (42 instead of 43 diagnostic codes, 349 instead of 368 compliance tests) and no gate saw it: CI regenerates the file in its runner and never commits it. A worker found it by accident. Fixed in `f4baf6f6`; the rule "run the website check before landing" is not written down anywhere.
4. **`--version` landed on master without a CHANGELOG line** because it was gated together with the green-master batch and the changelog worker died.
5. **CI stayed red for about two and a half days.** The fixes were small: one refactor, one override, one format run.
6. **I did not read the failing jobs of the CI runs on `e6d20d32` to `02c1eef8`.** I assumed the causes of `72335dc1` still held. The green run on `f4baf6f6` proves the assumption, after the fact.

## e) WHAT WE SHOULD IMPROVE!

### What I forgot

- That the website build rewrites `stats.ts`: every landing must include the website check, and a regenerated `stats.ts` must be committed.
- To tell each worker to commit after every green sub-step, so a killed worker leaves its finished part behind.
- To send #329 to the `--version` worker while it was idle; I gave the free slot to #332 and then the limit hit.
- That Discussions are disabled on the repository; I only found it while preparing decision 3.

### What I could have done better

- Run the green-master batch with at most one cheap worker (the css-what item was flash and took 90 minutes of wall-clock time) and keep the heavy quota for the items that need it.
- Land the green state before dispatching the other workers. CI would have been green by 08:00 instead of 02:14 the next day.
- Write the CHANGELOG line for `--version` myself before landing it.

### What I kept, on purpose

- The worktree protocol: build, gate and fast-forward. It produced four real commits and no red push, which is the first session since 2026-12-09 that can say so.
- Doing the clone fix myself. It was a 30-line refactor with the design already worked out; a worker prompt would have been longer than the diff.
- Asking the owner before deciding #332, #313, the history and the release moment. All four answers changed the plan.

### What could still be improved

- **Worker settings under a shared quota:** one heavy worker at a time, `glm-5.3-flash` for mechanical items, commit per green sub-step (question 2).
- **A gate for `stats.ts`:** `pnpm run verify` could compare the generated file with the committed one, or `sync-stats.mjs` could run inside `verify`.
- **Channel parameter descriptions are fabricated too:** `extractChannelParameters` in `src/builders/shared-utils.ts` writes `Channel parameter: <name>` for every address placeholder. That is the same class as #317 and nobody filed it. The AsyncAPI 3.1 parameter object does not require a description (and has no `schema` field any more; 3.0 had one).
- **`--version` beats `--help`** (like `node`, `pnpm` and `tsc`), and the combination has no test.
- **`pnpm exec typespec-asyncapi-import` fails at the workspace root** because the root package's own bin is not linked into `node_modules/.bin` (true before and after #324).
- **`docs/adr/0003-asyncapi-importer-architecture.md` line 94** lists the CLI options without `--version` (C10 covers that ADR).
- The release-preflight script has no "CI on origin is green" step (carried over).

## f) Things to get done next (ranked by impact)

| # | Task | Size | Tier | Value |
| - | ---- | ---- | ---- | ----- |
| ~~1~~ | ~~Close #314, #317, #315 and #324 with voice-checked comments~~ done — CLOSED on GitHub since 2026-12-12 02:45 UTC, each with a closing comment that names its fix commits (#314 at 7071132d and c89dc9be, #315 at 48f4a99a, #317 at 1da8f0c5, #324 at baad475a); state checked on 2026-12-13 and on 2026-12-14 with gh issue view | ~~XS~~ | ~~High~~ | ~~Hygiene~~ |
| ~~2~~ | ~~CHANGELOG.md `[Unreleased]` entries for the ten changes since 1.4.1~~ done — every one of the ten entries stands under Unreleased in `CHANGELOG.md` on master, read 2026-12-15: the importer type inference, the info.description fallback, the two texts nobody wrote, the visibility warning, the peer range 1.18, the emitter options page, the preflight script, the three CI jobs, the css-what override and --version | ~~S~~ | ~~High~~ | ~~Release~~ |
| ~~3~~ | ~~AGENTS.md correction pass: the nine stale claims, the preflight script, the daemon and worktree rule, the `stats.ts` rule, css-what, `audit.ignore`~~ done at `d2881ee5`, `6f33b2b4`, `60c44994`, `04444ebd`, `02b99ec3`, `8a4629ca`, `3039a708`, `fb44ca50`, `a4e7ff27` | ~~S~~ | ~~High~~ | ~~Memory~~ |
| ~~4~~ | ~~Move the audit dismissal from `auditConfig.ignoreGhsas` to `audit.ignore` (pnpm 12.9.0 deprecation)~~ done at `ae3ce959` | ~~XS~~ | ~~High~~ | ~~Toolchain~~ |
| ~~5~~ | ~~#332 per decision 2: parameters are messages, the return type is the reply; tests, README reply pattern, quick start, domain language, FEATURES.md~~ done at `ab1c74f2`, `73d74066` | ~~M~~ | ~~High~~ | ~~Correctness~~ |
| ~~6~~ | ~~#329: rewritten `--namespace` warning, file error sentences, YAML error without raw bytes~~ done at `e4e7f884`, `54d719cc`, `9d365653` | ~~S~~ | ~~Medium~~ | ~~CLI~~ |
| 7 | C14 per decision 3: state the copy in the decorators guide, close #313, open the Discussion (needs question 1) **→ routed to ROADMAP.md §Themes, the "Owner decisions in one sitting" row: decision 3 wants a Discussion kept open and GitHub Discussions are switched off on the repository; the copy itself is stated at `e3a31842` and #313 is closed** | S | Medium | Docs |
| ~~8~~ | ~~Fabricated channel parameter descriptions: file it, then take the description from the parameter's `@doc` and write none otherwise~~ done at `a05ba877` | ~~S~~ | ~~Medium~~ | ~~Honesty~~ |
| ~~9~~ | ~~`--version` against `--help` precedence test~~ done at `56e40634` | ~~XS~~ | ~~Low~~ | ~~CLI~~ |
| ~~10~~ | ~~C10 · #326: FAQ converter sentence and comparison answer~~ done at `203347dc`, `2d10148e` (2026-12-13 and 2026-12-14: the FAQ states the optional peer, and its tsp-asyncapi answer names the Import CLI) | ~~S~~ | ~~Medium~~ | ~~Docs~~ |
| ~~11~~ | ~~C10 · #326: importer terms in `docs/DOMAIN_LANGUAGE.md`~~ done at `8fdc2232` | ~~S~~ | ~~Medium~~ | ~~Docs~~ |
| ~~12~~ | ~~C10 · #326: ADR 0003 status, wording and option list~~ done at `35187c87` (2026-12-13: status Proposed to Accepted; the new Outcome section lists the shipped CLI with --version) | ~~S~~ | ~~Medium~~ | ~~Docs~~ |
| ~~13~~ | ~~C10 · #326: schema guide nullable `@encode`; FEATURES.md indexer rule~~ done at `fb627447`, `3c779a35` | ~~S~~ | ~~Medium~~ | ~~Docs~~ |
| ~~14~~ | ~~C10 · #326: README heading "30 Decorators" to 32; date-stamp both comparison tables~~ done at `7d245ce0`, `b4732e3a`, `4753aa61` (2026-12-13 and 2026-12-14: the heading says 32; the README and landing page tables name tsp-asyncapi 0.8.0 and the check date 2026-12-13) | ~~S~~ | ~~Medium~~ | ~~Docs~~ |
| ~~15~~ done 2026-12-16: every open item of the 01-03, 21-10 and 2026-12-12 reports has a verdict or a living row in `TODO_LIST.md` or `ROADMAP.md`, and the work that is still open is routed row by row | ~~Harvest into `TODO_LIST.md` and `ROADMAP.md`: the plan's C-tasks and section f of the 01-03, 21-10 and this report~~ | ~~S~~ | ~~Medium~~ | ~~Docs~~ |
| ~~16~~ | ~~Annotate the "17 tar dismissals" count error in the 02-27 report~~ done at `8b5efee5` (2026-12-14: correction notes now stand beside both wrong sentences) | ~~XS~~ | ~~Low~~ | ~~Docs~~ |
| ~~17~~ | ~~Website changelog page: "Diagnostics 40 codes" is hardcoded and wrong (43)~~ done at `67e6a756` (2026-12-13: the page now says 44 codes, 26 error + 18 warning) | ~~XS~~ | ~~Low~~ | ~~Docs~~ |
| 18 | Release 1.5.0 once 1 to 6 are green: bump, website changelog and FAQ, tag, stage, approval, finalize, deploy **→ routed to TODO_LIST.md §Release, the "Release 1.5.0" row** | M | High | Release |
| 19 | One real `pnpm run release:preflight` on a synced tree before the tag **→ routed to TODO_LIST.md §Release, the "Release 1.5.0" row: the script has existed since `c4f3a823`, and the one real run on a synced tree is its first step** | XS | Medium | Release |
| 20 | C13 · #322: fix the two spacing findings, then one report per sitting (annotate, `check-rows --strict`, banner, `git mv`, manifest row, README table), 25 reports **→ tracked as issue #322, which is open; the harvest runs one bounded round at a time, and this report was harvested on 2026-12-15** <!-- fresh:skip: tracked as GitHub issue #322, open --> | M × 25 | Medium | Docs |
| 21 | Remove the six scratch worktrees under `~/.cache/worktrees/` once their commits are landed (`tsa-int`, `tsa-csswhat`, `tsa-c12` are landed; `tsa-agents`, `tsa-changelog`, `tsa-332` are empty) **→ routed to TODO_LIST.md §Tooling / Environment, the "Remove the finished scratch worktrees" row** | XS | Low | Hygiene |
| ~~22~~ | ~~C17 · #319 and #328: `@channel(address, id)` from the importer, same-address channels, split `schema-adapter.ts` and `graph.ts`~~ done at `68246deb`, `a29bb2eb`, `b2d4bdd8` | ~~M~~ | ~~Medium~~ | ~~Importer~~ |
| ~~23~~ | ~~C18 · #327: `examples/imported-spec/` wired into `check-examples`~~ done at `1810b4d9` | ~~S~~ | ~~Low~~ | ~~Adoption~~ |
| ~~24~~ | ~~C19 · #318: RFC for messages that share one payload model~~ done at `e10954b7` (2026-12-13: ADR 0004 answers the RFC; the importer half stays open as issue #318, which is filed and in flight) | ~~M~~ | ~~Low~~ | ~~Modelling~~ |
| 25 | C20 · #323: bump `go-finding-src` in `md-go-validator`, then `nix flake update md-go-validator` **→ routed to TODO_LIST.md §Website QA & Brand Follow-ups, the "Bump `go-finding` to v1.15.1" row: issue #323 is open and needs the owner** | S | Low | Website |
| 26 | `stats.ts` drift guard inside `pnpm run verify` **→ routed to TODO_LIST.md §Tooling / Environment, the "Drift guard for the generated website statistics" row** | S | Low | Toolchain |
| ~~27~~ | ~~Dependabot: confirm a grouped PR replaces #309 for eslint, oxlint, typescript-eslint, starlight, sharp~~ done — the minor-and-patch group of Dependabot opened pull request #348 with 22 updates on 2026-12-14; it replaces #309, closed on 2026-12-09, and is still open | ~~S~~ | ~~Low~~ | ~~Toolchain~~ |
| ~~28~~ | ~~C21 website QA A: `.ico` fallback, manifest `id` and scope, `og.png` compression, llms anchor noise~~ done — the manifest id and scope are on master since `5d110d13`, the compressed social image at `19a5cec9`, the LLM anchor fix at `15500b1a` and `f65a3c22`; the `.ico` fallback was decided against on 2026-12-14, evergreen browsers only | ~~S × 7~~ | ~~Low~~ | ~~Site~~ |
| 29 | C22 website QA B: package-manager tabs, copy page, JSON-LD, visual QA **→ routed to TODO_LIST.md §Website QA & Brand Follow-ups, the "Package-manager tabs on install snippets" row, next to the copy page, JSON-LD, visual QA and playground browser rows** | S × 8 | Low | Site |
| ~~30~~ | ~~C23 Lighthouse budgets to measured scores~~ done at `3b2f66f7`, `b110324e` | ~~S~~ | ~~Low~~ | ~~Site~~ |
| ~~31~~ | ~~C24 `scripts/check-live-headers.mjs` as the last deploy step~~ done at `90097a11` | ~~S~~ | ~~Low~~ | ~~Deploy~~ |
| ~~32~~ | ~~C25 hero contract tests~~ done at `dd83b681`, `37cabf52` | ~~S~~ | ~~Low~~ | ~~Landing~~ |
| ~~33~~ | ~~C26 test-suite A: negative proof for P7 and P8, golden locks for unknown and nullable unions~~ done — the negative proofs for P7 and P8, the order assertion and the golden locks for unknown and nullable unions landed at `0b189d64` (2026-12-14); the coverage trend note was decided against as a standing task, the gate prints the average on every run | ~~S × 6~~ | ~~Low~~ | ~~Tests~~ |
| 34 | C27 test-suite B: `Status[]`, `Map<T>`, `Set<T>`, `./shared` end-to-end, parameter generators **→ routed to TODO_LIST.md §Test-Suite Integrity, the "Type-mapping tests for enum arrays" row; landed on master are the shared entry test at `422cf662`, the http-route fallback at `acb47fd8` and the both-emitters check at `ee8f816f`** | S × 9 | Low | Tests |
| 35 | C28 mutation audit, exit-zero flake, numeric `info.version` probe **→ routed to TODO_LIST.md §Test-Suite Integrity, the "Audit all `extractValue`/`refOrFallback` consumers for in-place" row; the exit-zero flake row was decided as NOT-DO pending evidence, and the numeric `info.version` probe has its own row** | S × 3 | Low | Tests |
| ~~36~~ | ~~C29 toolchain guards: `packageManager` pin, retire `tsx`, `minimumReleaseAgeExclude` tripwire~~ done at `afa08d28`, `7ad9242d` | ~~S × 5~~ | ~~Low~~ | ~~Toolchain~~ |
| 37 | C30 deliberate bump pass **→ routed to TODO_LIST.md §Dependency & Toolchain Refresh: the "Track typescript-eslint#10940" row holds the TypeScript 7 un-pin rule, the website `npm ci` job landed at `225c2bec`, and the bump pass itself is the "Re-attempt the reverted minor bumps as ONE verified pass" row** | S | Low | Toolchain |
| 38 | C31 documentation refresh: ROADMAP to the 1.4 era, CONTRIBUTING, derived counts **→ routed to TODO_LIST.md §Hygiene, the "Refresh ROADMAP to the current era" row, next to the CONTRIBUTING refresh and the typed test counts rows** | S × 6 | Low | Contributors |
| 39 | C32 hygiene sweeps: lychee, knip, nix-checker, gitleaks, codespell, markdownlint **→ routed to TODO_LIST.md §Hygiene, the "Evaluate knip adoption" row, next to the nix-checker row; the lychee triage and the gitleaks, codespell and markdownlint sweep landed at `1a2fbc11`** | S × 4 | Low | Repo |
| 40 | C33 cross-repository items **→ routed to TODO_LIST.md §Mixed-Emitter Ownership Track, §Hygiene and §Website QA & Brand Follow-ups, the "BuildFlow upstream handoff" row and its eight sibling rows** | S × 6 | Low | Fleet |
| ~~41~~ | ~~C34 baseline evidence against `tsp-asyncapi`~~ done at `612c1f96` | ~~M~~ | ~~Low~~ | ~~Ecosystem~~ |
| 42 | C35 proposal on microsoft/typespec#2463 **→ routed to TODO_LIST.md §Upstream Adoption, the "Draft + post decision-forcing proposal on microsoft/typespec#2463" row** | S | Low | Ecosystem |
| 43 | C36 response watch, demo spec, typespec.io listing **→ routed to TODO_LIST.md §Upstream Adoption, the "14-day response watch → D1 verdict" row, next to the killer demo spec and the typespec.io listing rows** | M | Low | Ecosystem |
| 44 | C37 owner decisions in one sitting **→ routed to ROADMAP.md §Themes, the "Owner decisions in one sitting" row** | S | Direction | Owner |

## g) Questions I can not answer myself

1. **Discussions are switched off on the repository** (`hasDiscussionsEnabled` is false, checked through the GraphQL API). Decision 3 needs one. May I switch them on through the GitHub API, or do you do it in the repository settings? **→ routed to ROADMAP.md §Themes, the "Owner decisions in one sitting" row: switching GitHub Discussions on, or naming another place for the question of decision 3**
2. ~~**Worker settings under the shared Z.ai quota.** Four GLM-5.4 workers at high or max reasoning exhausted the five-hour quota in about four hours and all four died mid-item. Which do you prefer: one or two heavy workers at a time, `glm-5.3-flash` wherever the item is mechanical, or a lower reasoning level?~~ done — settled on 2026-12-14, the owner ruled that one worker runs at a time (recorded in the 2026-12-15 08:05 status report)

## State to hand over

- **origin/master `f4baf6f6`:** green, run 48911175407, all four jobs passed. #338 closed. No open pull requests.
- **Open issues:** #313, #314 (fixed), #315 (fixed), #317 (fixed), #318, #319, #322, #323, #324 (fixed), #326, #327, #328, #329, #332 (rule decided, not built).
- **Landing protocol that works:** edit in a worktree under `~/.cache/worktrees/`; `pnpm install --frozen-lockfile` there takes about 20 seconds; gate with `bash <worktree>/.cache/probes/full-gate.sh <worktree>` (verify, examples, website check, `nix fmt`, audit; about 6 minutes when the box is idle); commit with `--no-verify`; in the main checkout `git merge --ff-only <sha>` and `git push origin master`. The daemon then has nothing to commit. Always include the website check so `website/src/data/stats.ts` is regenerated, and commit that file.
- **Scratch:** worktrees `~/.cache/worktrees/tsa-int` (at `f4baf6f6`, holds the gate script), `tsa-csswhat` (landed, holds `.cache/probes/svgo-smoke.mjs`), `tsa-c12` (landed), `tsa-agents`, `tsa-changelog`, `tsa-332` (empty, installed). Older, unrelated worktrees `tc-ci`, `tc-css-companion`, `tc-html-valid`, `tc-search`, `tc-signal-chip-repair` were there before this session and were not touched.
- **Z.ai:** the five-hour limit ended four workers on 2026-12-11; the reset time it reported (17:30:02) has passed. Z.ai only (decision 5).
- **Exact next steps:** f) 1 to 8, in that order, then the release (f) 18).
