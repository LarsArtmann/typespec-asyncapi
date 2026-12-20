# Status 2026-12-20 02:52: website truth batch landed, a named-union payload fix waits at the gate, knip evaluated, the worker is limited until 09:14

**Scope:** the stretch since the last status report (`docs/status/2026-12-18_16-39_website-features-landed-worker-limit-release-staged.md`), 12 commits on master, in detail the session of 2026-12-19 from about 17:00 CET to 2026-12-20 02:52 CET, on master `0eb679e7`.
**Plan:** `docs/planning/2026-12-06_05-37_SUPERB-post-1.4.0-correctness-first-and-backlog-drain.md` (C01 to C37).
**Method:** one Z.ai subagent at a time (owner ruling) for the report harvest; code, website and docs batches by the manager, each through the full gate in a worktree before it lands on master as a fast-forward.

**Verified here** (commands run between 02:45 and 02:52 CET):

- `git rev-parse HEAD origin/master`: both `0eb679e7`; the main checkout is clean. 12 commits since `8493cb83`, the landing of the last report.
- CI at `0eb679e7`: CI, Playwright, Lighthouse and CI Alert success (`gh run list`). At `5943ff34`: CI and Lighthouse success. At `b1a7df62`: CI success.
- Full gate on the website batch before it landed (at `5f4dd82a`): 155 test files, 1810 tests, 96.3 % line coverage, 0 clones, 22 pages with rendered Markdown, 943 links valid, audit clean, format 0 changed, all six stages exit 0.
- The named-union fix in the worktree (uncommitted): 11 tests in `test/compliance/union-variants.test.ts` pass under vitest and under Bun; with the compiled emitter patched back, the four new tests fail and the other seven pass; the compiled file was restored and compared byte for byte.
- Full gate on that uncommitted tree, two runs: examples, format and audit exit 0 both times; verify fails both times (jscpd: 1 clone in `src/schema-emitter.ts`); website failed once (the build could not fetch a font from `api.fontsource.org` at 23:12) and passed once.
- knip 6.56.2, run once with `pnpm dlx` and a throwaway configuration that is not in the repository: 20 unused exports, 22 unused exported types, 4 unused direct development dependencies of the root package and 2 of the website.
- Docs battery on `0eb679e7`: freshness, annotate, routing, stub, citations, stamps, vocabulary and agents PASS; audit-all FAIL with 122 reports replayed and 41 unharvested open items; cadence FAIL with 24 unarchived reports (threshold 15), the oldest 46 days old (threshold 21).
- npm at 02:45: `latest` is 1.4.1. Open on GitHub: #366 (new, filed this session), #323, #322; no pull request.
- The worker: its round 3 message failed with the usage limit of the 5-hour window; the limit resets at 2026-12-20 09:14:09.

**Not verified here:**

- The staged 1.5.0 (staging id `e3bf7552-543a-42f0-932f-0e731798f00f`): not re-read.
- The gates of the commits that landed before this session: listed from the commit subjects and the session's records, not run again.
- What happened between 23:15 and 02:45 CET: the session's last command before that pause ran at 23:15; no command of this session explains the pause.

## Summary

| Area | State |
| --- | --- |
| Master | `0eb679e7`, equal to `origin/master`; CI, Playwright and Lighthouse green |
| Release 1.5.0 | staged since 2026-12-16, not approved; npm `latest` is 1.4.1; master is 12 commits ahead of the last report and does not contain the fix for #366 |
| Website truth | landed at `5f4dd82a` and `0eb679e7`: npm version read from the registry, hero wraps and stacks, social card fits, empty page fails the gate |
| Correctness | #366 found, filed, fixed and tested in the worktree; the commit waits for one duplication finding |
| Report drain | 41 unharvested items in 12 reports (108 at the last report); the worker is limited until 09:14 |
| Docs battery | 8 of 10 gates pass; audit-all and cadence are red; not in CI |
| Dependency hygiene | knip evaluated, nothing applied: 4 unused root development dependencies, 1 unused website dependency, 42 unused exports |

## a) Fully done

### Landed in this stretch

| Commit | What | Evidence |
| --- | --- | --- |
| `8493cb83`, `827329dd` | The 16:39 report and its harvest: 32 next steps routed into the backlog, 2 backlog rows struck, 3 rows added. | commit |
| `cf0b8287`, `171f9dcf` | Browser tests on three engines: three projects in `website/playwright.config.ts`, three engines in the Playwright workflow, browser builds in the dev shell, a check that stops a run before the first test when a browser build is missing, and the first playground editor tests. Three backlog rows struck. | local run of 24 tests on chromium, firefox and webkit; CI run 50485352111 |
| `bd699128`, `d9caeced`, `3f4ff346`, `a934b996`, `b1a7df62` | The worker's second round (34 verdicts over three reports, cherry-picked), one repair of a verdict that named a file which does not exist, and the three leftovers of that round. | audit-all went from 108 to 41 items; annotate, routing and freshness pass |
| `5f4dd82a`, `0eb679e7` | The website tells the truth: the landing page, the footer and the structured data show the version the npm registry serves as latest (`publishedVersion` in `website/src/lib/published-version.ts`, read at build time, nothing shown when the registry does not answer); the hero code panes wrap and stack below 1024 pixels; the social card description is shortened to fit (`website/src/lib/social-card-text.ts`); the website gate fails when the rendered Markdown of a page is empty (`website/scripts/check-page-content.mjs`); `pnpm run review:shots` takes review screenshots (`website/scripts/review-screenshots.mjs`); the review record with eleven images under `docs/analysis/2026-12-19_website-review-in-a-real-browser/`. Three backlog rows and five rows of the 16:39 report struck. | full gate green; CI, Playwright and Lighthouse green at `0eb679e7`; 17 new unit tests under vitest and Bun |

### Found and settled without a change

| Item | Result | Evidence |
| --- | --- | --- |
| Probe: a numeric `info.version` | Nothing to fix. A number is written as text and reported, a string stays a string, and the written document validates. | `test/compliance/info-version-option.test.ts`, five tests |
| Probe: a scalar payload that goes through `$ref` | Correct. A custom scalar, an enum and a nullable scalar used as a message payload or a property are declared in `components.schemas` and their references resolve; the document validates. | probe compiled against the built emitter on `0eb679e7`: no diagnostic, no dangling reference, valid document |
| A model cannot alias a scalar (`model Id is string`) | The compiler rejects it (`is-model`), so that shape is not a payload case. | probe |
| Issue #366 | Filed from a draft that passed the voice checker. | `gh issue view 366` |

## b) Partially done

1. **The fix for #366 is written and tested, not committed.** A named union whose variants are not all named (`union Kind { a: "a", b: "b" }`) was a message with an empty payload, which accepts every value. The fix is a `reference` override on the schema emitter (a reference to a declared union is the union's own schema), four tests in `test/compliance/union-variants.test.ts`, and notes in the changelog, `AGENTS.md`, `docs/DOMAIN_LANGUAGE.md` and the schema guide. It sits uncommitted in the worktree under `~/.cache/worktrees/tsa-deps`. The gate fails on one duplication finding in `src/schema-emitter.ts`: jscpd matches `scalarDeclaration` against `enumDeclaration`, two declarations that are unchanged since master, where the same scan reports 0 clones. The cause is not understood; the next step is to read the token stream of the scan in debug mode and give the declaration hooks shapes that cannot match.
2. **The report drain is at 41 items in 12 reports.** The three largest: `2026-11-20_22-19` (8), `2026-12-02_09-22` (7), `2026-11-28_20-27` (5). The worker did 34 verdicts in its second round and hit its usage limit at the start of the third.
3. **knip is evaluated, not adopted.** Root package: `getModelPropertyValue` (`src/decorator-helpers.ts`), `refParameter` (`src/domain/models/asyncapi-document.ts`), `PROTOCOLS_WITH_BINDINGS` (`src/constants/binding-versions.ts`) and `GENERATED_BINDING_PROTOCOLS` (`src/constants/generated-bindings.ts`) are exported and used nowhere; three re-exports in `src/builders/_imports.ts` have no user; six functions and two constants are exported but used only in their own file. Direct dependencies nothing imports: `@typespec/rest`, `@typescript-eslint/eslint-plugin` and `@typescript-eslint/parser` in the root manifest, `playwright-core` in `website/package.json` (the brand PNG renderer imports `sharp` alone; nothing imports `playwright-core`). The website findings of the same run are not judged: knip saw no entry for the playground bundle, so its list for the website is incomplete.
4. **The website gate depends on the network.** The social card route passes no font, so astro-og-canvas fetches Noto Sans from `api.fontsource.org` for every build; at 23:12 that fetch failed and the website stage failed. The same failure is on record for 2026-11-23.

## c) Not started

1. The docs battery in CI (non-blocking while audit-all and cadence are red).
2. The archive ritual for the drained reports: 24 unarchived against a threshold of 15, the oldest 46 days against 21.
3. The release steps that need the approval on npmjs.com: finalize, deploy, smoke test, the note in `AGENTS.md`, then the next release.
4. Plan items C35, C36 and C37.
5. The backlog row of the two probes: it closes with the commit of the #366 fix.

## d) Went wrong

1. **The worker is limited again.** I sent the round 3 instructions right after the reset of 22:58; one step later the provider answered the usage limit of the 5-hour window again, now until 09:14:09. No provider was switched.
2. **Two duplication findings on one edit.** I reshaped the union hooks after the first finding without running the duplication detector on the file alone; the full gate (4 minutes) then reported a second clone that I cannot explain yet. The detector run on a single file reports nothing, so only the full scan sees it.
3. **The website stage failed once on a font fetch.** Not caused by this session's change; the build fetches a font at build time.
4. **A false reason stands in two notes.** `playwright-core` is ignored in `.github/dependabot.yml` and described in `AGENTS.md` as the runner behind the browser test pin that must move together with it. It is a direct dependency of the website that nothing imports; the right change is to remove it.
5. **Finished work is uncommitted.** The fix for #366 exists only in the worktree. The worktree is outside `/tmp` and the daemon does not touch it, but a lost disk would lose it.
6. **A pause of three and a half hours.** The clock jumped from 23:15 to 02:45 between two commands; nothing in this session accounts for it.

## e) What to improve

1. Run `pnpm exec jscpd src scripts` right after an edit in a file that is near a limit, not four minutes later in the full gate.
2. Keep `src/schema-emitter.ts` short: it has 398 lines of 400 with the fix. The declaration hooks for scalars, enums, unions and arrays belong in a module of their own.
3. Commit work in the worktree as soon as its tests pass, on a branch that is not landed until the gate is green, so that a gate failure never holds uncommitted work.
4. Remove the font fetch from the build: read a font file that is installed with the site's font packages and pass it to the social card route.
5. Remove dependencies that nothing imports instead of teaching tools to ignore them, and correct the two notes that carry the false reason.
6. Adopt knip as a pinned development dependency with one configuration for the root package, after the dead exports are gone.
7. Do not run the harvest worker while the main session works heavily on the same provider: the limit came back after one message.
8. Harvest the reports myself while the worker is away, one commit per report, instead of leaving 41 items for a worker that may not return.
9. Check CI after every landing on the same day; the landings before 23:00 were checked only at 02:45.

## f) Next

| # | Task | Impact | Effort | Category |
| --- | --- | --- | --- | --- |
| 1 | Unblock the fix for #366: read the token stream of the duplication scan, give the scalar, enum and union declaration hooks shapes that cannot match, run the full gate, commit, strike the probe row of the backlog, land, close #366 with the evidence. | High | S | Correctness |
| 2 | Commit the regenerated `website/src/data/stats.ts` (471 to 475 compliance tests) together with the fix. | Low | S | Website |
| 3 | Pass a font file to the social card route in `website/src/pages/og/[...slug].ts` so the website build fetches nothing. | Medium | S | Website |
| 4 | Remove `playwright-core` from the website manifest with `pnpm remove`, drop its line from `.github/dependabot.yml`, correct the note in `AGENTS.md`. | Medium | S | Dependencies |
| 5 | Remove `@typespec/rest`, `@typescript-eslint/eslint-plugin` and `@typescript-eslint/parser` from the root manifest with `pnpm remove`; correct the family note in `AGENTS.md`. | Low | S | Dependencies |
| 6 | Delete the four dead exports and the three unused re-exports knip found. | Low | S | Quality |
| 7 | Drop the `export` from the six functions and two constants that only their own file uses. | Low | S | Quality |
| 8 | Adopt knip: pinned, one configuration for the root package that ignores exports used in their own file, a script that is part of `pnpm run verify`. | Medium | M | Quality |
| 9 | Move the declaration hooks of the schema emitter into their own module and give the file room under the 400-line limit. | Low | M | Quality |
| 10 | Add scalar, enum and named-union payloads to the generators of the property suite, so a regression of #366 is caught by a random spec too. | Medium | S | Testing |
| 11 | Harvest `2026-11-28_20-27` (5 items): one commit, verdicts on evidence. | High | M | Documentation |
| 12 | Harvest `2026-12-02_09-22` (7 items). | High | M | Documentation |
| 13 | Harvest `2026-11-20_22-19` (8 items). | High | M | Documentation |
| 14 | Harvest `2026-11-19_21-17` (5) and `2026-11-23_20-17` (4). | High | M | Documentation |
| 15 | Harvest `2026-11-21_03-35` (4) and the five reports with one or two items. | High | M | Documentation |
| 16 | Harvest this report: rows of b), d), e) and f) into `TODO_LIST.md` or `ROADMAP.md`, with pointers back. | High | M | Documentation |
| 17 | Archive the drained reports with the full ritual (banner, row in `docs/status/archived/MANIFEST.md`, removal from the live table in `docs/status/README.md`, pointer repairs) until the cadence gate passes. | Medium | L | Documentation |
| 18 | Run the docs battery in CI, non-blocking while audit-all and cadence are red. | Medium | M | CI |
| 19 | After 09:14: one worker round on one report, its shas verified against `origin/master` before the cherry-pick. | Low | M | Documentation |
| 20 | After the approval of 1.5.0: finalize the release, deploy the website, smoke-test the published package, update the note in `AGENTS.md`. | High | M | Release |
| 21 | Cut the next release from master once #366 has landed and the staged version is settled. **→ routed to TODO_LIST.md §Release, the "Cut 1.5.1 once 1.5.0 is live" row: that row now names the fix for #366 (2026-12-20)** | High | M | Release |
| 22 | Resolve #322 (the red battery and the unarchived reports) once rows 15 to 17 are done. | Medium | M | Documentation |
| ~~23~~ | ~~Check CI after every landing of the next session.~~ NOT-DO 2026-12-20: not a task, a practice of every session; it stands in e) 9. | ~~Low~~ | ~~S~~ | ~~CI~~ |

## g) Open for the owner

1. **1.5.0 has been staged since 2026-12-16 and does not contain the fix for #366.** Approve 1.5.0 as staged and release the fix in 1.5.1, or withdraw it for a release cut from today's master?
2. **The worker's limit came back after one message past its reset.** Should I keep it on Z.ai and wait for each reset, move it to another provider (your order, per the rule of 2026-12-02), or harvest the remaining 41 items myself in this session?
3. **The session lost three and a half hours between 23:15 and 02:45 without a command of mine.** Was the machine suspended, or should I look for a cause in the session?

## Live remainder

Open items of this report, by section:

- b) 1 (the fix for #366 waits at the gate), 2 (41 items in 12 reports), 3 (knip evaluated, nothing applied), 4 (the build fetches a font).
- c) every item.
- d) 1 (worker limited), 2 (duplication finding), 3 (font fetch failed once), 4 (two false notes), 5 (uncommitted work), 6 (the pause).
- e) 1 to 9.

The §f rows are harvested into `TODO_LIST.md` in the same pass (rows 11 to 15 and 22 are backlog rows of their own under §Hygiene, row 21 is routed to the 1.5.1 row of §Release, row 23 is struck); the items of b), d) and e) are listed in f) and wait for the drain. Rows 19 to 21 need the owner's answer to g).

Audit after that harvest (03:25 CET): 123 reports replayed, 39 unharvested open items. Three old rows got their verdict in the same pass: `2026-11-04_02-06` row 24 (done at `225c2bec`, the `video-install` job of 2026-12-08), `2026-12-02_09-22` row 2 (done at `ac8dad41`, the merge of PR #295) and `2026-11-04_02-06` row 18 (routed to the drain row of the backlog).
