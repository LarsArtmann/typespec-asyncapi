# Status 2026-12-18 16:39: two website features landed, the harvest worker hit its usage limit, release 1.5.0 still staged

**Scope:** the stretch since the last status report (`docs/status/2026-12-16_05-23_release-staged-three-fixes-landed-harvest-in-progress.md`), 49 commits on master, in detail the session of 2026-12-18 from 14:04 to 16:44 CET, on master `63047b2e`.
**Plan:** `docs/planning/2026-12-06_05-37_SUPERB-post-1.4.0-correctness-first-and-backlog-drain.md` (C01 to C37).
**Method:** one Z.ai subagent at a time (owner ruling) for the report harvest, single commands and small features by the manager, every code batch through the full gate in a worktree before it lands on master as a fast-forward.

**Verified here** (commands run between 16:17 and 16:44 CET):

- `git rev-list --count`: 49 commits since the last report's pin `704db169`, 56 since the tag `v1.5.0`. Every sha named in a) is an ancestor of `63047b2e` (`git merge-base --is-ancestor`).
- Full gate on the two code batches of this afternoon, logs read after each run: `4df6c440` + `132f42cf` (151 test files, 1790 tests, 96.3 % line coverage, 0 clones, all six stages exit 0) and `63047b2e` (152 test files, 1793 tests, 96.3 %, 0 clones, all six stages exit 0).
- Website checks on the built site of `63047b2e`: 24 pages, 943 internal references valid, 21 per-page Markdown files, a hash-covered CSP on 24 pages, axe 0 violations on 24 pages.
- CI at `63047b2e`: CI, Playwright, Lighthouse and CI Alert success (`gh run list`, 16:41). The same four at `132f42cf`, `98ba472f` and `95342f07`.
- The built `dist/llms-full.txt`: 23 sections; `# Import CLI` follows `# Emitter options` and precedes `# Examples`, 308 lines, 48 table rows in 5 tables.
- Local three-engine browser run at `63047b2e`: 24 tests (8 tests on chromium, firefox and webkit) passed in 14.1 s.
- Issue states read at 16:30: #313, #318, #321 and #326 closed; #323 open.

**Not verified here:**

- npm `latest` (last read at 14:04: 1.4.1) and the staged 1.5.0 (staging id `e3bf7552-543a-42f0-932f-0e731798f00f`); neither was re-read.
- The docs-gates battery (last run on `98ba472f`: audit-all FAIL with 108 unharvested items, cadence FAIL with 23 unarchived reports, oldest 44 days). This report adds to the unharvested count.
- The two step D commits in the worker's worktree (`050951bf`, `117afa03`): not reviewed, not landed. (reviewed and landed since, as `acb8e036` and `158b916d`.)
- Everything that landed before 14:04 is listed from the commit subjects and this session's todo list; their gates were not run again.

## Summary

| Area | State |
| --- | --- |
| Master | `63047b2e`, equal to `origin/master`; CI, Playwright, Lighthouse and CI Alert green |
| Release 1.5.0 | tagged `v1.5.0` on `d102abf2`, staged since 2026-12-16; npm `latest` was 1.4.1 at 14:04; master is 56 commits ahead of the tag |
| Plan C01 to C37 | 26 done or closed, 6 partly done, 5 not started (table in a); C13 is the long one |
| Harvest (C13) | round 2 step D: 2 of the 108 items' reports committed in the worker's worktree; the worker hit the Z.ai 5-hour usage limit at about 16:40 and was resumed on the owner's order at 16:43 |
| Website | 4 of the 8 items of C22 landed (tabs, JSON-LD, page Markdown, feedback prompt); 4 open |
| Tooling finding | a local three-engine browser run works with the packaged browsers; not yet wired into CI or the dev shell |

## a) Fully done

### Landed this afternoon (14:04 to 16:44)

| Commit | What | Evidence |
| --- | --- | --- |
| `4df6c440`, `132f42cf` | Every documentation page offers its Markdown: a "View as Markdown" link and a "Copy as Markdown" button next to the title. The text is the page's section of `llms-full.txt`, split at build time by `website/scripts/write-page-markdown.mjs` (`website/src/lib/page-markdown.ts`, `PageTitle.astro`, `PageActions.astro`). | `test/unit/page-markdown.test.ts` (6 tests), 2 Playwright tests, full gate green, CI green at `132f42cf` |
| `63047b2e` | Every documentation page but the 404 ends with "Was this page helpful?" and a link that opens a GitHub issue prefilled with the page address (`PageFeedback.astro`, a `MarkdownContent` override, `website/src/lib/feedback.ts`). The website build now fails when a page shows none of its Markdown. | `test/unit/page-feedback.test.ts` (2 tests), 1 Playwright test, negative proof (slot removed: exit 1, 19 pages named), full gate green, CI green |
| `eb77d84a`, `3f2a793f` | Package-manager tabs (npm, pnpm, yarn, bun) on six documentation pages; the CSP fixer now hashes inline `<style>` blocks too. | `test/unit/package-manager-tabs.test.ts` (4 tests), gate: 1784 tests, 0 clones |
| `34fe0c45`, `ca5033f9`, `95342f07` | Lockfile-only dependency pass; jsdom held at 31.0.1 with the reason in `AGENTS.md`, the backlog and `.github/dependabot.yml`; 14 citations repointed at the `.mdx` pages. | `pnpm install --frozen-lockfile`, full gate green |
| `80b88c15`, `ccfb0816`, `5dd9ff0b`, `4153dbff`, `98ba472f` | Round 2 step C: 25 verdicts in four archived reports, 51 stale pointers repaired. | battery on `98ba472f`: freshness, annotate, routing, stub, citations, stamps, vocabulary and agents pass |
| `44d65238` | Step B corrections: three backlog rows struck because the code had finished them (#309 and #321 closed). | commit |

### Earlier in the stretch (commits verified on master, gates not re-run)

| Commit | What |
| --- | --- |
| `49319a89`, `427c7b6b`, `627cb886`, `34820e5d` | #357: a union of models is `anyOf` unless a literal tag makes it exclusive; issue closed |
| `17c9ab82`, `54ff243c`, `98c959f2`, `22565058` | Harvest and archive of the 2026-12-15 report; one Changed section in the changelog |
| `0f6db080` | Every TypeSpec code block of the documentation compiles as printed (`test/unit/docs-code-blocks.test.ts`) |
| `2bed48a7`, `1d1b5755` | C31: contributing guides in line with the toolchain and the release process |
| `6f9bb895` | TypeSpec family on compiler 1.19.0 with the encode fix |
| `70205cb3`, `ed4d709e`, `4296d379`, `71e67bf6` | C30: linters and website build dependencies; Dependabot pull requests merged (#360, #339, #361 at `ba2b9c69`, `932609c2`, `38e1c05d`) or closed (#348, #362, #363); backlog rows struck |
| `c583bf77`, `67e0697f` | C22: TechArticle and BreadcrumbList JSON-LD on every documentation page |
| `13caafd9` | Round 2 step B: 46 verdicts in the 2026-12-09 report |

### Plan coverage, read at 16:30 from the backlog and the issue states

| Status of the plan item | Items |
| --- | --- |
| Done (backlog rows closed earlier in this stretch or the issue closed) | C01, C02, C03, C04, C05, C07, C08, C09, C10, C11, C12, C15, C16, C17, C18, C21, C24, C25, C27, C30, C31, C34 |
| Closed without an RFC | C19 (#318 closed; the backlog row is NOT-DO since 2026-12-18), C14 (#313 closed) |
| Partly done | C13 (harvest), C22 (4 of 8), C23 (1 of 2), C28 (the version probe open), C29 (`tmp-*.test.ts` ignore open), C32 (knip evaluation open) |
| Not started | C20 (blocked on #323), C33, C35, C36, C37 |
| Unverified | C06 (issue #321 closed; the "allow-list the lint group" half was not found in the backlog), C26 (its four rows were not found in the backlog under their original wording) |

## b) Partially done

1. **C13, round 2 step D.** The worker has committed verdicts for two reports in her worktree: `050951bf` (the 2026-12-04 17-46 report, fourteen follow-ups) and `117afa03` (the 2026-12-06 02-01 report, thirteen follow-ups); a third report was in progress when Z.ai answered "Usage limit reached for 5 hour. Your limit will reset at 2026-12-19 01:32:25" (about 16:40, after 1 h 20 min, 287 tool calls, $13.50). She was resumed at 16:43 on the owner's order, on the same provider and model. Open: review and cherry-pick her commits, then the rest of the 108 items. Blocker: the provider's usage limit. Effort: M per round of three reports. Update of 19:35: her three commits are on master as `acb8e036`, `158b916d` and `27544a85`, plus the sha fix `0660349d`; the audit lists 73 items.
2. **C22, website QA B.** Tabs, JSON-LD, page Markdown and the feedback prompt are on master. Open: screenshots of `/` at 1440, 768 and 390; the Safari and Firefox check of the playground overlay editor; visual QA of `guides/mixing-with-openapi`; the social card of that guide. Uncommitted in the worktree `tsa-deps`: `website/playwright.config.ts` with three projects (chromium, firefox, webkit), 24 of 24 tests green locally. Effort: M.
3. **C23.** Lighthouse budgets are calibrated (2026-12-14). The `llms-full.txt` half is verified today by reading the built file, but the backlog row is still open. Effort: S.
4. **C29.** Four of five guards are on master. Open: `test/**/tmp-*.test.ts` in `.gitignore`. Effort: S.
5. **C28.** The consumer audit and the flake root cause are closed. Open: the probe of a numeric `info.version` and of a scalar payload that goes through `$ref`. Effort: S.
6. **C32.** Lychee, gitleaks, codespell and markdownlint sweeps are done. Open: the knip evaluation. Effort: M.

## c) Not started

- **C20:** the `md-go-validator` release and the flake update. Blocked: #323 needs a push to another repository.
- **C33, cross-repository:** the BuildFlow upstream handoff (4 findings), the dead `~/.npmrc` token line on this machine, the github-voice body guard, two SKILLS items.
- **C35:** the decision-forcing proposal on microsoft/typespec#2463.
- **C36:** the killer demo spec, the pre-alignment dry-run, the typespec.io listing, the 14-day response watch.
- **C37:** the owner decisions in one sitting (npm-surface ADR, branch protection, Dependabot automerge, CI deploy workflow and its secret, `/guides` index, `docs/_archive` policy, `global.out.css`, `scripts/ns-test/`, the announcement item, the Spectral comparison copy, three questions of the 02-01 report).
- **1.5.1:** cut after 1.5.0 is live; it carries the #359 fix `b86b94b1` and what lands before the cut.
- **Release steps after the approval:** `finalize-release.yml`, website deploy, fresh-install smoke test, the `AGENTS.md` sentence that still says the release is staged.
- **The playground editor has no browser test.** The 8 Playwright tests never type into the editor; `test/unit/playground-engine.test.ts` covers the engine in-process only.

## d) Went wrong

1. **The feedback override emptied all 21 documentation pages, and every website check stayed green.** On its first build `check:html`, `check:llms`, `check:ld`, `check:csp` and axe (24 pages, 0 violations) passed on pages without content. `check:links` failed only because two per-page Markdown files were missing, and the build step failed only because two pages share the title "Decorators". Root cause: the manager rendered the upstream default `MarkdownContent` component, which carries no children, instead of `<slot />`. Fixed in `63047b2e` before anything reached master: the slot is restored and the build now fails for any page that shows none of its Markdown's headings (negative proof run: exit 1, 19 pages named). Severity: would have shipped 21 empty pages. Remaining gap: the check needs a section with level-two headings.
2. **The docs battery is red on master.** audit-all FAIL (108 unharvested items at `98ba472f`) and cadence FAIL (23 unarchived reports, oldest 44 days); remembered from the 15:02 run. This report adds open items to that count.
3. **Two files state a falsehood about local browsers.** `AGENTS.md` and `.github/workflows/playwright.yml` say local NixOS shells cannot launch a browser. Wrong since today: chromium 159.0.8154.6, firefox 159.0 and webkit 27.2 launch when `PLAYWRIGHT_BROWSERS_PATH` points at the packaged browsers (`/nix/store/w8d3331b18mzcwsb5xhsspq1mcac3b16-playwright-browsers`). The raw downloads under the host default `/mnt/buildcache/playwright` still fail on missing libraries. Not yet corrected.
4. **The harvest worker ran into the provider's 5-hour usage limit** after 287 tool calls. Until the reset at 01:32 or the owner's decision on a provider switch, no worker can run.
5. **1.5.0 has been staged for two days.** Master is 56 commits ahead of the tag; users on 1.4.1 have none of the fixes.
6. **Bookkeeping.** The session summary of 14:04 contradicted itself about the page Markdown batch (one line called it landed, another uncommitted); the worktree held it uncommitted and the todo entry was wrong. It landed at 15:47.
7. **Two full gates for one batch.** The first gate report of the feedback batch looked incomplete, so a second run was started before the first had reported; cost 2 min 36 s on a loaded machine.

## e) What to improve

1. **A first-class content check.** Fail the website build when a page's `.sl-markdown-content` is empty, also when its section has no level-two headings. Today the guard hangs on the headings of the Markdown section only.
2. **Run the browser tests on three engines, locally and in CI.** Keep the three projects, install the three engines in `playwright.yml`, set `PLAYWRIGHT_BROWSERS_PATH` in the dev shell, and fail fast in the configuration when a browser build is missing.
3. **Test the playground editor in a browser.** Typing, the 350 ms debounce, YAML output, the scroll sync between textarea and backdrop, the absence of a classic scrollbar, the error state. This is what the Safari and Firefox row has asked for since 2026-11-04.
4. **Review the website with real screenshots.** Both features of this afternoon were shipped without being seen; the local browsers can now render them.
5. **Correct the two false statements about local browsers** and date tooling claims in `AGENTS.md`.
6. **Harvest section f) of this report** once the worker's backlog edits have landed; she edits `TODO_LIST.md` right now.
7. **Write a status report each day of a long drain.** The previous report was 49 commits and two and a half days old.

## f) Next

| # | Task | Impact | Effort | Category |
| --- | --- | --- | --- | --- |
| ~~1~~ | ~~Review and land the worker's step D commits (`050951bf`, `117afa03`, the third report): cherry-pick into `tsa-int`, check every done sha with `git merge-base --is-ancestor`, run the pointer check, `nix fmt`, `docs-gates run`, land with the base check.~~ done at `acb8e036`, `158b916d`, `27544a85`, `0660349d` (2026-12-18: every done sha the worker cited is an ancestor of master, all 190 pointers land on the first line of their item, and `0660349d` points one verdict at the squash commit that is on master) | ~~High~~ | ~~S~~ | ~~Documentation~~ |
| 2 | Continue step D in rounds of three reports until `docs-gates freshness --audit-all` lists 0 items. | High | L | Documentation |
| 3 | Archive the drained reports with the full ritual (live-remainder banner, manifest row, removal from the live table, `git mv`) until the cadence gate passes. | Medium | M | Documentation |
| ~~4~~ | ~~Harvest this report's f) into `TODO_LIST.md` and `ROADMAP.md`.~~ done 2026-12-18, in the commit that lands this report (every open item of this table names its living row in `TODO_LIST.md` or `ROADMAP.md`; items 1, 10, 28 and 29 carry their verdict inline) | ~~Medium~~ | ~~S~~ | ~~Documentation~~ |
| ~~5~~ | ~~Browser matrix: three projects in `playwright.config.ts`, three engines in `playwright.yml`, `PLAYWRIGHT_BROWSERS_PATH` in the dev shell, a fail-fast check of the browser builds.~~ done 2026-12-19 at `cf0b8287`: three projects in `website/playwright.config.ts`, three engines in `playwright.yml`, `PLAYWRIGHT_BROWSERS_PATH` in the dev shell, and a check that stops a run before the first test when a browser build is missing; CI run 50485352111 passed | ~~High~~ | ~~M~~ | ~~Quality~~ |
| ~~6~~ | ~~Playground editor tests on three engines: type, debounce, YAML output, scroll sync, no classic scrollbar, error state, reset. Closes "Verify the playground overlay editor in Safari/Firefox".~~ done 2026-12-19 at `cf0b8287`: `website/tests/e2e/playground.spec.ts`, green on the three engines | ~~High~~ | ~~M~~ | ~~Quality~~ |
| ~~7~~ | ~~Screenshot `/` at 1440, 768 and 390 with the local browsers and store the images as review artefacts.~~ done 2026-12-19 at `5f4dd82a`: `pnpm run review:shots` in `website/`, and `docs/analysis/2026-12-19_website-review-in-a-real-browser/README.md` holds eleven of the images | ~~Low~~ | ~~M~~ | ~~Quality~~ |
| ~~8~~ | ~~Visual review with screenshots of the page actions row, the feedback box and `guides/mixing-with-openapi`; fix what looks wrong.~~ done 2026-12-19 at `5f4dd82a`: the review found a false npm badge, cut lines in the hero and a cut social card, and all three are fixed there | ~~Medium~~ | ~~M~~ | ~~Bug~~ |
| ~~9~~ | ~~Confirm the social card of the mixing guide renders (OG image route, text fits).~~ done 2026-12-19 at `5f4dd82a`: the card had cut its last description line; `cardDescription` shortens the description, and the card is in the review record | ~~Low~~ | ~~S~~ | ~~Quality~~ |
| ~~10~~ | ~~Strike the C23 row with today's reading of `llms-full.txt`.~~ done 2026-12-18, in the commit that lands this report (the backlog row is struck: the built `llms-full.txt` at `63047b2e` holds the section with its five tables between Emitter options and Examples) | ~~Low~~ | ~~S~~ | ~~Documentation~~ |
| 11 | Add `test/**/tmp-*.test.ts` to `.gitignore` and strike the row. | Low | S | Cleanup |
| 12 | Probe a numeric `info.version` and a scalar payload through `$ref`; file an issue or fix it. | Medium | S | Bug |
| 13 | Correct the browser statements in `AGENTS.md` and `playwright.yml`. | Medium | S | Documentation |
| 14 | Content check of every documentation page that does not depend on section headings. | Medium | S | Quality |
| 15 | Evaluate knip against the frozen public API surface. | Low | M | Cleanup |
| 16 | Owner: approve 1.5.0 on npmjs.com, or decide to cut from master instead. | High | owner | Release |
| 17 | After the approval: `finalize-release.yml`, `nix run .#deploy-website`, fresh-install smoke test, the `AGENTS.md` release sentence. | High | S | Release |
| 18 | Cut 1.5.1 once 1.5.0 is live. | High | M | Release |
| 19 | C20: bump and release `md-go-validator`, then update the flake input (needs the #323 decision). | Low | S | Build |
| 20 | C33: BuildFlow upstream handoff, four findings. | Low | M | Fleet |
| 21 | C33: remove the dead `~/.npmrc` token line on this machine. | Low | S | Cleanup |
| 22 | C33: github-voice body guard and the two SKILLS items. | Low | M | Fleet |
| 23 | C35: draft the proposal for microsoft/typespec#2463 for the owner's review. | Medium | M | Ecosystem |
| 24 | C36: killer demo spec, pre-alignment dry-run, typespec.io listing. | Low | L | Ecosystem |
| 25 | C37: the owner decisions in one sitting. | High | owner | Decision |
| 26 | Decide whether an operation with an HTTP decorator still gets `bare-op-assumed-rest`. | Medium | S | Decision |
| 27 | CI deploy workflow for the website (needs `FIREBASE_SERVICE_ACCOUNT`). | Low | M | Decision |
| ~~28~~ | ~~Re-verify C26 (test-suite A): its four rows are not in the backlog under their original wording.~~ done — the four rows are struck backlog rows: the negative-proof pass for P7 and P8, the order-asserting variant of P8 and the golden locks for unknown and nullable unions are done at `0b189d64`, and the coverage trend row is NOT-DO as a standing task because the gate prints the average on every run (read in the struck block of `TODO_LIST.md`, 2026-12-18) | ~~Low~~ | ~~S~~ | ~~Documentation~~ |
| 29 | Re-verify the "allow-list the lint group" half of C06. **→ routed to TODO_LIST.md §Hygiene, the "Dependabot: allow-list the `typescript-eslint-eslint` group" row: that row exists and is open, so the half is tracked (2026-12-18)** | Low | S | Documentation |
| 30 | Replace the typed test counts in `FEATURES.md` and `ROADMAP.md` (stale at 1275) with a derived stat (open backlog row). | Low | M | Documentation |
| 31 | Close out the source items of the two landed website rows in the archived reports of 2026-10-23 and 2026-12-15. **→ routed to TODO_LIST.md §Hygiene, the "Drain the status-report corpus (#322)" row: the two archived source items (`2026-10-23_12-00` lines 266 and 267) still pass the audit through the titles of the struck rows, so their verdict waits for that drain** | Low | S | Documentation |
| 32 | Run the docs battery in CI (`docs-gates run`, non-blocking while audit-all and cadence are red) so that a red gate is seen without a hand run. | Medium | S | CI |

## g) Open for the owner

1. **1.5.0 has been staged since 2026-12-16 and master is 56 commits ahead of the tag.** Do you approve 1.5.0 as staged, or should it be withdrawn in favour of a release cut from today's master? Approval needs your 2FA on npmjs.com; nothing here can do it.
2. **Which cross-repository actions may I perform myself?** #323 (the `md-go-validator` release), the BuildFlow upstream filing and the SKILLS items all need a push to a repository of yours or a post in your name.
3. **What is the budget for the harvest worker?** Step D spent $13.50 in 80 minutes before the 5-hour usage limit; the remaining reports need several more rounds. Is there a cap per worker or per day, and may I move the worker to another provider when the limit is hit?

## Live remainder

Open items of this report, by section:

- b) 1 (step D and the rest of the 108 items), 2 (four website QA items), 3, 4, 5, 6.
- c) every item.
- d) 2 (battery red), 3 (two false statements), 4 (usage limit), 5 (release staged).
- e) 1 to 7.

All of them are listed in f) and not yet harvested into `TODO_LIST.md` or `ROADMAP.md`: the worker edits `TODO_LIST.md` at the time of this report, so the harvest waits for her commits to land. Items 16 to 27 of f) need the owner.
