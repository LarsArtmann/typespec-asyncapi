# Status 2026-12-16 05:23: release 1.5.0 staged, three more fixes landed, harvest in progress

**Scope:** the session from 2026-12-15 08:05 to 2026-12-16 05:23 CET, on master `704db169` plus the batch this report lands with.
**Plan:** `docs/planning/2026-12-06_05-37_SUPERB-post-1.4.0-correctness-first-and-backlog-drain.md`.
**Method:** one Z.ai subagent at a time (owner ruling), single commands and small fixes by the manager, every batch through the full gate in a worktree before it lands on master.

## Summary

| Area | State |
| --- | --- |
| Master | `704db169` (a daemon commit that bumps one flake input), plus this report's batch: 1738 tests, 467 compliance tests, 17 examples, all six gate stages green |
| CI at `6aee7d85` | CI, CI Alert, Playwright and Lighthouse green |
| Release 1.5.0 | tagged `v1.5.0` on `d102abf2`, staged on npm by run 49629483875 (staging id `e3bf7552-543a-42f0-932f-0e731798f00f`); npm `latest` is still 1.4.1 until the owner approves it |
| Issues closed since the last report | #355, #356, #359 |
| Issues filed since the last report | #357 (open), #359 (fixed) |
| Open issues | #322 (harvest in progress), #323 (cross-repo, owner), #357 (design decision) |
| Open pull requests | #360 (semver 7.8.6 in `website/video`), #348 and #339 (Dependabot) |
| Workers | the harvest worker is running on the third round; her five commits are not landed yet |
| Backlog | 75 open rows with this batch (83 at the last report) |

## a) Fully done

### Release 1.5.0 is cut and staged

- The release commit `8cd17567` sets the version, opens `## [1.5.0] - 2026-12-15` in the changelog, writes the website changelog section and the table row, and moves the FAQ to 1.5.0.
- The same commit refreshes the documents that had drifted since August: README (lower-bound test counts, a staged publishing description instead of the retired direct publish, the version row that still said 1.0.0), FEATURES (header figures, refresh log, testing table, example count), ROADMAP (a Current State for 1.5.0, and the four "shipped (Unreleased)" markers dated).
- `pnpm run release:preflight` passed all eight checks on `d102abf2`; the annotated tag was pushed and the release workflow's `verify` and `stage` jobs succeeded.

### Correctness fixes on master

| Issue | What was wrong | What is emitted now | Commits |
| --- | --- | --- | --- |
| #355 | `model Sub extends Lookup<{ a: string }> {}` lost the base's record; an instantiation without a declarable name lost its base | the base's whole schema in `allOf`, for both | `66cbe28d` |
| #356 | `model Measurement is string[]` was referenced and never declared (the shape the Import CLI writes for an array payload) | declared under its name; an imported document round-trips | `397b6e23` |
| #359 | a channel could be keyed by whitespace only or by a string with a line break, with no diagnostic | `missing-channel-path` for a blank address, `invalid-channel-id` for a control character; an ID with spaces stays allowed | `b86b94b1` |

Each fix has compliance or integration tests that were red before it, negative proofs on the compiled emitter, a changelog entry, a memory rule and a guide or README sentence.

### Supply chain

- A new advisory (GHSA-rfgr-cjwv-66j6, ReDoS in `semver` range parsing) turned the `audit` stage red on 2026-12-16. `@typespec/compiler` pins `semver` 7.8.5 exactly, so the override `"semver@^7": "^7.8.6"` in `pnpm-workspace.yaml` moves the tree to the patched version (`3f91b0ca`). Dependabot opened #360 for the npm-managed video package.

### Documentation and backlog

- `examples/unknown-payload` (the seventeenth example): an `unknown` payload as a message and as a property, with a README that says when to use it (`48608344`).
- The semantic reference test accepts an inline payload (`6aee7d85`); it used to require every message payload to be a `$ref`.
- Eight backlog rows struck with their evidence: #312, #316, #310, the diagnostic count test, the pin wording, the coverage exit-zero row (not done, pending evidence), the unknown payload example, the mutation audit.
- Memory file: the staged release and what remains for it, the block syntax of a named union on compiler 1.18.1, where test counts are recorded, the three fixes, the hex literal rule.

### Landing with this report

- The mutation audit of the shared schema paths (C28.1): two mutation sites only, `declareSchema` on a fresh container and `propertyToSchema` on a shallow clone; both consumers of `extractValue` place results into fresh containers. A new compliance test gives two properties of one array type and two of one literal different decorators; without the clone the second array property gets the first one's `minItems` (negative proof).

## b) Partially done

| Item | State | What is missing |
| --- | --- | --- |
| Release 1.5.0 | staged on npm | the owner's approval on npmjs.com, then `finalize-release.yml`, the website deploy, a fresh-install smoke test, and the memory sentence that still says the release is staged |
| C13 harvest, #322 | the worker harvested all three reports in five commits on her worktree (`0a0d4693`, `6a86452e`, `264f4b89`, `e16e228e`, `4b1bfcfd`); archiving is under way | her archive commit, the battery measurement after, my review, cherry-pick, gate, landing, the comment on #322 |
| #357 | filed with a reproduction and a proposed fix | the decision between `oneOf` and `anyOf` for unions that are not discriminated |
| Daemon commit `704db169` | one flake input bumped on master by the auto-commit daemon, unpushed when this report was written | a CI run on it; this report's batch lands on top of it |

## c) Not started

- C22 website QA B: package-manager tabs, copy as Markdown, the feedback widget, TechArticle and BreadcrumbList JSON-LD, screenshots, the Safari and Firefox overlay check, the visual QA of the mixing guide, the social card.
- C30: one deliberate bump pass for the reverted minors and the TypeScript 7 track.
- C31 remainder: CONTRIBUTING from Bun to pnpm and vitest.
- C32 remainder: knip, nix-checker and markdownlint (tools not installed here).
- C33: the cross-repository items (BuildFlow upstream, SKILLS, crush-config, the dead `~/.npmrc` line).
- C35 and C36: the proposal on microsoft/typespec#2463 and the response watch (owner decision).
- C37: the owner decisions (npm-surface ADR, branch protection, Dependabot automerge, the CI deploy workflow and its secret, `docs/_archive` policy, `global.out.css`, `scripts/ns-test/`).
- Closing or merging the three open pull requests.

## d) Went wrong

1. **Two issue drafts landed without the formatter** and turned the `format` job red at `f3f70b2e`; the CI alert opened #358, and the fix `0a34f68c` closed it. The rule was already written down: format before every landing, also for a document.
2. **Five failed script runs on the release documents:** anchors that did not match the file (a line-wrapped sentence, a changelog message that starts in column 0, a sentence with another wording), and a wrong edit that broke an import block of a test (repaired in the next step).
3. **Six attempts for one probe** because my own TypeSpec was invalid (a comma between properties, `model X = A | B`, `union X = A | B;`). The last one produced a memory rule.
4. **Five lint rounds on the channel fix:** a control-character regular expression, a template expression, the spread of a string, a hex literal that prettier lowercases, an escaped backslash. Each cost a format, lint and test run.
5. **Two gate runs were lost to late findings:** the `semver` advisory broke the `audit` stage of a finished batch, and the new example broke a semantic test that assumed every payload is a reference.
6. **The provider limit cut the harvest worker for the eighth time.** She had committed three of her five commits; the resume finished the third report.
7. **The daemon moved master under a gated batch** (`flake.lock`), so the batch had to be cherry-picked onto it before landing.

## e) What to improve

- Run the formatter twice before every commit, without exception.
- Copy TypeSpec for probes from existing tests; do not write new syntax from memory.
- Write lint-clean code from the start: compare code points instead of a control-character regular expression, no spread of a string, decimal code points, `String.raw` for a backslash.
- Read a test that walks every example before adding an example.
- Read master's head right before a landing; the daemon can have moved it.
- Give the harvest worker smaller rounds, so a quota cut costs one report, not three.

## f) Next

Harvested on 2026-12-17. A struck row is done, with its evidence; a routed row is open and names the living row that owns it.

| # | Task | Size | Tier | Value |
| --- | --- | --- | --- | --- |
| ~~1~~ | ~~Land this batch; check CI on master, including the daemon's flake input~~ done: landed as `b656795b`; CI, CI Alert, Playwright and Lighthouse are green at `785fc065` | ~~XS~~ | ~~High~~ | ~~Release~~ |
| 2 | Owner: approve `@lars-artmann/typespec-asyncapi@1.5.0` on npmjs.com **→ routed to TODO_LIST.md §Release, the "Release 1.5.0" row** | XS | High | Release |
| 3 | After the approval: `gh workflow run finalize-release.yml -f version=1.5.0`, `nix run .#deploy-website`, a fresh-install smoke test, update the memory sentence **→ routed to TODO_LIST.md §Release, the "Release 1.5.0" row** | S | High | Release |
| ~~4~~ | ~~Review the harvest worker's report, cherry-pick her commits, gate, land, comment on #322 with the battery before and after~~ done on 2026-12-17: her seven commits are on master with the three archived reports, see `docs/status/archived/MANIFEST.md`; #322 stays open for item 17 | ~~S~~ | ~~Medium~~ | ~~Docs~~ |
| 5 | Decide #357 (`anyOf` for unions that are not discriminated); implement with tests and regenerated golden files **→ routed to TODO_LIST.md §Hygiene, the "Decide #357" row** | M | Medium | Emitter |
| 6 | Merge or close #360, #348 and #339 **→ routed to TODO_LIST.md §Dependency & Toolchain Refresh, the "Merge or close the open Dependabot pull requests" row** | S | Medium | Toolchain |
| 7 | C22 website QA B, one piece per batch **→ routed to TODO_LIST.md §Website QA & Brand Follow-ups, the "Package-manager tabs on install snippets" row and the sibling rows of that section** | M | Medium | Website |
| 8 | C31: CONTRIBUTING from Bun to pnpm and vitest **→ routed to TODO_LIST.md §Hygiene, the "Refresh CONTRIBUTING.md commands/testing guidance from Bun/bun:test" row** | S | Low | Docs |
| 9 | C30: one deliberate bump pass; keep TypeScript 6.0.3 **→ routed to TODO_LIST.md §Dependency & Toolchain Refresh, the "Re-attempt the reverted minor bumps as ONE verified pass" row** | M | Medium | Toolchain |
| 10 | Strike the backlog rows the 1.5.0 release closed **→ routed to TODO_LIST.md §Release, the "Release 1.5.0" row: the last strike belongs to closing the release** | XS | Low | Docs |
| 11 | Remove the worktrees `tsa-355` and `tsa-c13` when their commits are on master **→ routed to TODO_LIST.md §Tooling / Environment, the "Remove the finished scratch worktrees under `~/.cache/worktrees/`" row** | XS | Low | Tooling |
| 12 | C32: knip and nix-checker when the tools are installed **→ routed to TODO_LIST.md §Hygiene, the "Evaluate knip adoption for the frozen public API surface" row and the "Review nix-checker's 2 remaining info suggestions" row** | S | Low | Tooling |
| 13 | C33: the cross-repository items the owner approves **→ routed to TODO_LIST.md §Hygiene, the "BuildFlow upstream handoff" row and the "Bump `go-finding` to v1.15.1" row** | M | Low | Cross-repo |
| 14 | C35 and C36: the upstream proposal and the response watch **→ routed to TODO_LIST.md §Upstream Adoption, the "Draft + post decision-forcing proposal on microsoft/typespec#2463" row and the "14-day response watch" row** | M | Medium | Upstream |
| 15 | C37: the owner decisions, one sitting **→ routed to ROADMAP.md "Owner decisions in one sitting"** | S | Medium | Owner |
| 16 | A 1.5.1 release for #359 and what follows **→ routed to TODO_LIST.md §Release, the "Cut 1.5.1 once 1.5.0 is live" row** | S | High | Release |
| 17 | Drain the rest of the status-report corpus: the 02-27 report next, the 24 bare items in four old archived reports, the annotate findings, archiving down to the cadence limit **→ routed to TODO_LIST.md §Hygiene, the "Drain the status-report corpus (#322)" row** | L | Medium | Docs |

## g) Open for the owner

See the message that carries this report.

## Live remainder

Every open item of this report is routed in f): items 2 and 3 to the "Release 1.5.0" row, 5, 8, 12, 13 and 17 to `TODO_LIST.md` §Hygiene, 6 and 9 to §Dependency & Toolchain Refresh, 7 to §Website QA & Brand Follow-ups, 10 and 16 to §Release, 11 to §Tooling / Environment, 14 to §Upstream Adoption, and 15 to `ROADMAP.md` "Owner decisions in one sitting".
