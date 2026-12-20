# TODO List

Short-term, actionable work. Completed items live in CHANGELOG, not here.
Long-term ideas and RFCs live in ROADMAP, not here.

Originally harvested from the 2026-08-14 full code review
(`docs/reviews/archived/2026-08-14_full-code-review.html`), re-verified
against code 2026-08-21 (docs-health pass) and again 2026-09-13 (this
session, which also executed the remaining emitter/test items — see
CHANGELOG `[Unreleased]`). The 2026-08-21 22:57 cleanup session had fixed
~20 items whose TODO entries were stale; all were verified in code before
removal.

---

## Release

- [ ] **Release 1.5.0** — tagged and staged on 2026-12-15: annotated tag
      `v1.5.0` on `d102abf2`, `pnpm run release:preflight` passed on the
      pushed master, Release run 49629483875 staged
      `@lars-artmann/typespec-asyncapi@1.5.0` (staging id
      `e3bf7552-543a-42f0-932f-0e731798f00f`). Open: the owner's approval
      on npmjs.com, then `gh workflow run finalize-release.yml -f
version=1.5.0`, `nix run .#deploy-website`, a fresh-install smoke
      test and the memory sentence that still says the release is staged
      (docs/status/archived/2026-12-15_08-05:137 and :170 and :98; also
      from docs/status/2026-12-18_16-39:130 and :131).
      npm `latest` is 1.4.1 until then
      (docs/status/archived/2026-12-12_02-16:162 and :163; also from
      docs/status/archived/2026-12-10_21-10:146 and :148 and
      docs/status/archived/2026-12-10_01-03:75 and :138 and :143,
      docs/status/2026-12-09_02-27:185). While on npmjs.com, re-verify
      that the trusted-publisher card still reads "Validated" and record
      the answer in `AGENTS.md` (docs/status/2026-11-21_07-33:121).
- [ ] **Cut 1.5.1 once 1.5.0 is live** — it carries the #359 fix
      (`b86b94b1`), the fix for #366 once that has landed, and whatever
      lands before the cut: bump, changelog, preflight, tag, staged publish
      (docs/status/2026-12-16_05-23 §f item 16); also from docs/status/2026-12-18_16-39:132
      and docs/status/2026-12-20_02-52:117).
- [x] **Correct the stale #318 sentence in the changelog** — NOT-DO
      2026-12-18: the sentence is true. Run against the importer at
      `ed4d709e`: two channel messages over one `integer` schema are
      rejected with `A payload shared by several messages must be an object
schema.`, and only a single message over a scalar payload is
      imported (since #351, `0cf63d57`). The 1.5.0 entry needs no
      correction
      (docs/status/archived/2026-12-15_08-05:138).
- [x] **Finish the 1.4.0 release** — DONE 2026-12-05: staged by Release run
      47556297850, approved by Lars, finalize run 47563232977 created the
      GitHub release; npm `latest` = 1.4.0, website redeployed.

- [x] **Release v1.0.0 — SHIPPED 2026-09-30** (tag `v1.0.0`, npm `latest` +
      `beta` dist-tags, provenance attested — sigstore logIndex 3009748579,
      GitHub release created; verified from a clean registry install: fresh
      project, spec compiles, output AJV-valid against the official
      AsyncAPI 3.1.0 schema):
  - [x] Decision: semver commitment — freeze public API (30 decorators,
        EmitterOptions, output contract, `./shared`); retitle ROADMAP's
        v0.4.0 direct-AST rewrite as the internal-only 1.1.0
  - [x] CHANGELOG 1.0.0 entry (fold `[Unreleased]`) + package.json bump
  - [x] README de-beta-ification + stability statement
  - [x] Tag `v1.0.0` → provenance workflow; fresh-install smoke test
  - [ ] ADR npm-surface decision (`docs/adr/0002`): trademark posture + npm
        package surface — the last open row there; unblocks README and
        release-checklist work (docs/status/2026-11-04_17-42:134).
        (also from docs/status/archived/2026-12-15_08-05:160).
- [ ] Verify the npm package page renders the README `<picture>` logo
      after the next publish; add a raster fallback if npm strips it
      (docs/status/archived/2026-11-02_01-20:232).
      (also from docs/status/archived/2026-12-15_08-05:158).
- [ ] Provenance verification instructions in the README — how consumers
      verify sigstore/provenance on the package
      (docs/status/archived/2026-10-03_13-58:333).
      (also from docs/status/archived/2026-12-15_08-05:158).
- [x] Ship 1.2.0 + 1.3.0 through npm STAGED publishing — DONE 2026-11-21 ~06:30 UTC, both approved and live, latest = 1.3.0 (supersedes
      the "allow direct publish" plan, 2026-11-21 ~03:05; that toggle
      will NOT be flipped): npm's intended maximum-security model is
      stage-only — CI runs `npm stage publish` over OIDC
      (`.github/workflows/release.yml`, rebuilt 2026-11-21), a
      maintainer approves each staged version with 2FA on npmjs.com,
      and `.github/workflows/finalize-release.yml` then verifies the
      version is live, downloads the exact published tarball and
      creates the GitHub release (idempotent). Fuse: a successful
      stage publish before 2026-11-23 02:30 UTC validates the
      trusted-publisher card; otherwise delete + recreate it. Five
      direct-publish attempts failed (404 before the card existed,
      then 403 `OIDC permission denied for this action` at
      02:44/02:52/02:56 UTC); local CLI `npm publish` cannot
      substitute (EOTP per write, 2FA cannot be delegated). ORDER:
      stage 1.2.0 from `release/1.2.0` (33dd90d6 = exact v1.2.0 tree +
      stage workflow; the tag's own workflow still uses the deleted
      NPM_TOKEN) → approve → stage 1.3.0 from master (`gh workflow run
release.yml -f dry_run=false`) → approve → `gh workflow run
finalize-release.yml -f version=1.3.0` (v1.2.0's GitHub release
      already exists; don't finalize it). Dist-tags DONE 2026-11-21:
      beta/alpha removed via `npm login` + `npm dist-tag rm`;
      npmjs.com has NO dist-tag UI. Status comment on #297:
      issuecomment-7020669604.
  - [x] Post-publish verification — DONE 2026-11-21: both versions live, SLSA provenance present for each, fresh-install smoke test green (published 1.3.0 compiles + parser-clean), single dist-tag `latest`, v1.3.0 GitHub release Latest with the published tarball, website deployed (original checklist: watch the publish
        job (five failed direct-publish exercises 2026-11-19→21; now
        staged — see the staged-release item above), then
        `npm view @lars-artmann/typespec-asyncapi version` → 1.3.0,
        provenance attestation on the npm page, fresh-install smoke test
        (new project, compile, AJV-validate), dist-tags reduced to
        `latest` only, confirm the prerelease `--tag latest` branch did
        NOT fire (1.3.0 is stable). The GitHub release is created by
        `finalize-release.yml` AFTER approval (staged publishing,
        2026-11-21) — the approved version is fetched with `npm pack`
        from the registry so the release asset matches the published
        tarball byte for byte. v1.2.0's release stays as the GitHub-only
        record of what shipped there.
        FINALLY deploy the website (`nix run .#deploy-website`): its
        hero/FAQ/stats already say v1.3.0 and were verified locally, but
        deploying before the npm publish would advertise a version
        `npm install` cannot give yet.
  - [x] ~~Remove the stale `alpha` dist-tag~~ DONE 2026-11-21: all three
        dist-tags had been re-pointed at 1.1.0 as "intentional prerelease
        channels", but the owner retired `beta`/`alpha` outright — both
        were removed with `npm login` (browser 2FA) + `npm dist-tag rm`;
        an expired local token had made this look UI-only, but npmjs.com
        has no dist-tag UI at all. `latest` is the only dist-tag.
  - Resolved en route 2026-09-30 (release blockers fixed before the tag):
    Dependabot bumped package.json without regenerating pnpm-lock.yaml
    (frozen-lockfile CI failure), `typescript` had drifted to ^7.0.2
    (typescript-eslint has no TS 7 support — pinned back to ^6.0.3,
    typescript-eslint held at 8.70.x), jscpd 5.3.3 surfaced 3 pre-existing
    clones (fixed via `InfoOptionalFields`, `ServerConfigData` Pick, and
    `subdirectoryNames` extractions). Gate green at tag time: 1236 tests,
    98.0% coverage, 0 clones.

## Post-Merge Follow-ups (harvested 2026-11-19 from the PR-sweep reports)

- [x] **PR #295 (import CLI) review track** — DONE 2026-12-05: merged as
      ac8dad41 after a probe-driven review and three CodeRabbit passes (every
      finding fixed in a cited commit). `@typespec/openapi3` stays an optional
      peer dependency, needed only when schemas are imported. Reference page:
      `website/src/content/docs/reference/import-cli.mdx`.
- [x] ~~**Emitter: honor `@operationId` in metadata lookups** (#312) — when the ID
      differs from the operation's declaration name, summary, tags, traits,
      bindings, security refs and replies are dropped because builders find
      the operation by declaration name (`operationOfType` in
      `src/builders/types.ts`). Key the lookups by the effective name or the
      Operation type, then lift the importer's "summary dropped" warning and
      its documentation.~~ DONE, released in 1.4.1: operations are found by
      their TypeSpec type (`operationOfType`), and the importer writes
      `@operationId` and `@summary` side by side (2026-12-15).
- [x] ~~**Importer: infer `type: object` for untyped nested schemas** (#316) — today a
      nested schema without `type` becomes `unknown` and loses its
      properties with a warning; the `@typespec/openapi3` converter already
      infers an object from `properties`.~~ DONE at `620638b3` (2026-12-14,
      unreleased at 1.4.1): a schema with object keywords and no `type` is
      imported as an object with one `normalized-value` warning.
- [x] ~~**`@security` without a `scheme` emits a dangling reference or a
      misleading error** (#310) — `#{ name: "x" }` emits a `$ref` to a scheme
      that was never registered with no diagnostic; inline scheme fields
      report "Unsupported security scheme type 'undefined'".~~ DONE, released
      in 1.4.1 (`missing-security-scheme` with its two message variants,
      `unknown-security-scheme` at emit time).
- [x] **CI alerting on daemon-push failures** — DONE 2026-11-19:
      `.github/workflows/ci-alert.yml` (workflow_run on CI/Release) opens or
      comments on a single `ci-alert`-labeled tracking issue for every failed
      run (Release failures always alert; CI only on master/main — PR runs
      stay excluded) and auto-closes it once CI on master is green again. No
      third-party actions to pin; actionlint clean, heredoc logic dry-run
      verified locally. **NOT LIVE YET** (verified 21:17 CET): it sits in
      daemon commits not yet pushed — GitHub's workflow list has no "CI
      Alert". Once pushed, `workflow_run` only observes runs started AFTER
      the landing, so the 19:58Z Release failure predates it and will never
      alert; the first incident after the push is the live-fire test.
      (`docs/status/2026-11-19_07-36_merge-sequence-phase2.md` §f.13)
- [x] **Property-test seeds for the new 1.2.0 behaviors** — DONE
      2026-11-19: `specArbitrary` now generates optional channel IDs
      (`@channel(address, id)`) and optional discriminated variant families
      (`@discriminator("kind")` + 2-4 derived models); all six original
      properties run over the enriched space, and two new invariants lock the
      behaviors directly: P7 (channel key = `id ?? address`, every ref agrees
      incl. RFC 6901 token escaping) and P8 (variant expansion: one message
      per variant, base excluded, payload refs per variant schema).
      (`docs/status/2026-11-18_23-23_pr-review-sweep-master-red-ci-fix.md` §f.32)
- [x] **E2E test: `@channel(address, id)` with `split-schemas`** — DONE
      2026-11-19: `test/e2e/channel-id-split-schemas.test.ts` (6 tests:
      id-keyed channels, op pairing at a shared id, separation of distinct
      ids at one address, ref-chain rewriting to external schema files, file
      emission, YAML flavor).
      (`docs/status/2026-11-18_23-23_pr-review-sweep-master-red-ci-fix.md` §f.33)
- [x] (repo: fleet) **Daemon-push CI health sweep** — DONE 2026-11-19
      (agent sweep, 57 active repos): **16 red**, worst: BuildFlow (every
      gate red across the whole 15-run window — no green in days); nextd,
      project-dependency-graph, gh-constellation, index, Code-To-CV-Agent,
      mr-sync, sox-cra, crush-config (gitleaks), pim-sync, blog, CV red
      12h-1.3d; go-cqrs-lite, dnsblockd, templ-components flipped red within
      ~2h of the sweep (same daemon blind spot). Follow-up: port
      `ci-alert.yml` to the red repos (owner call per repo), triage BuildFlow
      first. This repo's own reds (Release dispatch failure, Dependabot
      minimatch) are handled in the Release section and below.
      (`docs/status/2026-11-18_23-23_pr-review-sweep-master-red-ci-fix.md` §f.35)
- [x] **Dependabot `minimatch` failures** — DONE 2026-11-19: Dependabot
      Updates failed 3x from 12:51Z (new advisory fetch for the documented
      GHSA-g3hv-75wg-m249 dismissal — only patched minimatch releases are
      ESM-only, spectral-core is CJS). Added `ignore:
dependency-name: minimatch` to the root npm updater in
      `.github/dependabot.yml` with the rationale as a comment.
- [ ] **Close the loop on the import CLI pull request and issues** — comment on
      PR #295 that the CLI shipped in 1.4.0 (the pull request is by baywet), and give #310 to
      #329 a milestone and `size/*` labels; read on 2026-12-17: the pull request carried no such
      comment and the issues had neither (docs/status/2026-12-06_02-01:225 and :226).
- [ ] **Import CLI: read `allOf` composition** — today the keyword is reported
      with `Schema keyword is not imported.`, and a named schema built only
      from `allOf` is rejected with the message that a named schema requires a
      supported, explicit non-null type; decide how composition maps to
      TypeSpec, `extends` for one reference or an intersection for several
      (docs/status/2026-12-02_10-08:83); `oneOf` and `anyOf` are not read either, so no union comes out of the input (docs/status/2026-12-02_06-19:185).

## Dependency & Toolchain Refresh (2026-11-04, harvested from the BuildFlow triage session)

- [x] **Re-attempt the reverted minor bumps as ONE verified pass** — DONE
      2026-12-18: every named target is reached or passed on master, each
      through a gated pass. Locked now: oxlint 1.98.0, vitest 5.1.0, astro
      7.4.8, tailwindcss and `@tailwindcss/vite` at the newest version of
      their ranges, astro-og-canvas beyond 0.13.3, html-validate 11.21.0,
      hyperframes ^0.10.4; eslint 10.17.0, typescript-eslint 8.76.0 and
      sharp 0.35.6 landed in `70205cb3` with the full gate, `typescript`
      stays exact 6.0.3 and no `minimumReleaseAgeExclude` exists. What
      `pnpm outdated` still lists is either a major (fast-check 5.0.0,
      TypeScript 7) or younger than the 24-hour cutoff, which the weekly
      Dependabot run picks up (docs/status/archived/2026-12-12_02-16:181,
      docs/status/archived/2026-12-10_01-03:144).
- [ ] **File the pnpm-update drift upstream in LarsArtmann/BuildFlow** —
      it bumps manifests without regenerating pnpm-lock.yaml and writes
      `minimumReleaseAgeExclude` bypasses (observed 2026-10-03 and
      2026-11-04). `verify-before-filing` + `github-voice` passes first;
      include today's half-written-lockfile evidence (importer `specifier:`
      fields rewritten, package resolutions stale).
- [ ] **Rebuild the BuildFlow binary** (maintainer, other repo) — preflight
      warned the binary was built at `74a9212` while HEAD is ahead:
      `cd ~/projects/BuildFlow && nix build . && nix run .#reinstall`.
      (also from docs/status/archived/2026-12-15_08-05:161).
- [x] **vulnix toolchain CVEs (binutils, bison, ada, async, …)** — DELIBERATE
      NON-FIX at project level (2026-11-04): these ride the nixpkgs revision
      in `flake.lock`, are build-time-only toolchain packages, and none ship
      in any artifact this repo publishes. Revisit on the next nixpkgs
      channel bump; do not chase per-CVE patches in-repo.

- [x] **Merge or close the open Dependabot pull requests** — DONE
      2026-12-18: #360 merged as `ba2b9c69` and #339 as `932609c2` (both
      lock-only, `npm ci` and `npm audit` clean on the combined lock),
      #361 as `38e1c05d`; #348 closed as obsolete after its content landed
      through two gated passes, the TypeSpec family (`6f9bb895`) and the
      linters with the website dependencies (`70205cb3`). The
      `minor-and-patch` group excludes `@typespec/*` since, so the family
      stays in its own group (docs/status/2026-12-16_05-23 §f item 6).
- [ ] **Take jsdom past 31.0.1 once Bun runs it** — 31.3.0 makes the Bun
      coverage run fail in `test/unit/hero-copy-target.test.ts` with
      `TypeError: undiciInterceptors.decompress is not a function` (vitest on
      Node passes with the same lockfile). Found on 2026-12-18 in the gate for
      Dependabot PR #363, which was closed as obsolete; `.github/dependabot.yml`
      ignores `jsdom` since then. Re-attempt with the next Bun of the dev
      shell (`pnpm -r update jsdom`, restore the manifests, lockfile-only
      install, full gate), and remove the ignore once the coverage run passes.
- [ ] **Take @playwright/test past 1.65.1 once nixpkgs packages 1.66** —
      1.66.0 needs browser builds (chromium 1259, firefox 1586, webkit 2405)
      that no nixpkgs revision shipped on 2026-12-19; the dev shell provides
      the builds of nixpkgs' playwright 1.65.2 (1255, 1572 and 2388), which
      1.65.x uses, and `website/playwright.config.ts` stops a run whose
      builds are missing. Found on 2026-12-19 while wiring the browser
      matrix; `.github/dependabot.yml` ignores the package since then.
      Re-attempt when `nix eval --raw
github:NixOS/nixpkgs/nixos-unstable#playwright-driver.version` names a
      1.66 (`nix flake update nixpkgs-playwright`, `pnpm -r update
@playwright/test`, restore the manifests, lockfile-only install, full
      gate, browser tests in the dev shell), then remove the ignore.

## Mixed-Emitter Ownership Track (harvested 2026-10-03 from the SUPERB plan + 11-20 report §f)

Feature work (route-facts ownership, new diagnostics, docs, locks) is DONE
and gate-green — see `docs/status/2026-10-03_13-27_mixed-emitter-ownership-execution.md`.
What remains is the gated release chain and the tail:

- [x] **Post the #252 reply** — DONE 2026-10-03 on Lars's explicit order:
      [issuecomment-5970180678](https://github.com/LarsArtmann/typespec-asyncapi/issues/252#issuecomment-5970180678)
      (fresh draft, voice-checked 0/0, `--kind comment`; the lost /tmp original
      was unrecoverable and the 13-27 report never contained its text). Draft
      kept at `docs/drafts/issue-252-reply.md`.
- [x] **Release 1.1.0** — DONE 2026-10-03: tagged `v1.1.0` (annotated, commit
      `2d06b977`), pushed, release.yml green, npm `latest` → 1.1.0. The
      pre-tag ritual caught a live manifest re-drift (BuildFlow pnpm-update
      replay overwrote `typescript`/`eslint` pins minutes after a manual
      restore — second occurrence 2026-10-03); restored + committed atomically
      before tagging. Feeds the M22 BuildFlow handoff.
- [x] **⏳ Post the upstream microsoft/typespec issue** — DONE 2026-10-03:
      filed as [microsoft/typespec#12105](https://github.com/microsoft/typespec/issues/12105)
      (NOTICE provenance banner + review ledger ticked; TL;DR asks for an
      implicit-verb warning AND duplicate-operation errors that name the
      operations). Remaining: watch for maintainer response.
- [x] **⏰ eslint 10.12.0 bump** — SUPERSEDED (2026-11-19): the tree already
      resolved eslint 10.14.0 (verified via `pnpm why minimatch`), so the
      10.12.0 window is long gone; eslint rides the "one verified pass"
      dependency item above if it ever needs a deliberate bump again.
- [ ] **⏰ After the BuildFlow baseline WIP lands** — remove
      `.bf-jscpd-worktree`, reinstall buildflow from the main URL, verify
      version is not `-dirty`.
- [ ] **⏳ BuildFlow upstream handoff** — 4 findings (pnpm-update lockless
      manifest writes; `minimumReleaseAgeExclude` bypasses; result cache can
      replay GREEN over live-RED; `nix profile install` same-URL no-op) plus
      the 5 pre-existing BuildFlow-repo lint issues. Ownership question open
      (file in BuildFlow tracker vs hand to the baseline session).
      (also from docs/status/archived/2026-12-12_02-16:184,
      docs/status/archived/2026-12-10_21-10:165,
      docs/status/archived/2026-12-10_01-03:156,
      docs/status/archived/2026-12-15_08-05:161,
      docs/status/2026-12-09_02-27:198;
      docs/status/2026-12-18_16-39:134).
- [ ] **⏳ crush-config lessons commit** — worktree placement for relative
      replaces; result-cache masking; lossy-grep failures.
- [ ] **Decide whether an operation with an HTTP decorator still gets
      `bare-op-assumed-rest`** — the emitter reports every operation it leaves
      out of the event document, so a REST operation with `@get` or `@route`
      under `@service` warns although nothing is ambiguous, and the README and
      the mixing guide show a `#suppress` on the REST operation to stay
      warning-free (2026-12-18). Option: stay silent when the operation
      carries a `TypeSpec.Http` decorator and keep the warning for an
      operation that http routes by inference. That edits the locked test
      "signals every excluded bare operation via bare-op-assumed-rest". (docs/status/2026-12-18_16-39:140).

## Hygiene (harvested 2026-10-03 from the 11-20 report §f)

- [x] Watch `http-cache-semantics` for a patched release → remove the
      `ignoreGhsas` entry. DONE (verified 2026-12-14): 4.3.0 patched
      GHSA-ch52-4w7c-c8xp, `47cb57f0` (2026-10-23) removed the dismissal,
      and `audit.ignore` in `pnpm-workspace.yaml` holds exactly one entry,
      the minimatch dismissal.
- [x] ~~Lychee 99 findings triage (mostly sandboxed-network false positives in BuildFlow runs; fix or archive genuinely dead links).~~ done at `1a2fbc11`: a run on the host passes 217 links; `docs/_archive` (35 dead links of archived records) and npm website links (403 to scripted clients) are excluded in `lychee.toml`
- [x] ~~**Decide #357: `anyOf` for a union of models that is not
      discriminated** — two models whose shapes overlap both match a
      value, and the emitted `oneOf` then rejects that value. Switching
      changes emitted documents and golden files; implement with tests
      once decided~~ (docs/status/2026-12-16_05-23 §f item 5). DONE
      2026-12-17 at `49319a89`: a union is `anyOf`, and `oneOf` only
      where every variant requires a property with its own literal
      values, so a tagged union keeps its output; #357 is closed.
      (also from docs/status/archived/2026-12-15_08-05:143).
- [ ] **Decide on YAML anchors for a repeated schema object** — the YAML
      writer links the second occurrence of one schema object with an
      anchor and an alias; union variants are copied since `b5c93662`,
      and for every other repeated object the choice is open between a
      deep copy per occurrence and a note in the schema guide
      (docs/status/archived/2026-12-15_08-05:153).

- [ ] **Drain the status-report corpus (#322)** — harvest
      the other live reports (`2026-12-09_02-27` got a verdict on each of
      its 46 rows on 2026-12-18); give the 24 bare items in four old
      archived reports a verdict and correct their banners, which claim
      every item is resolved; clear the annotate findings; archive down to
      the cadence limit (docs/status/2026-12-16_05-23 §f items 4 and 17).
      (also from docs/status/2026-12-09_02-27:168 and :175;
      docs/status/2026-12-18_16-39:116 and docs/status/2026-12-18_16-39:117;
      docs/status/2026-12-20_02-52:107, docs/status/2026-12-20_02-52:108,
      docs/status/2026-12-20_02-52:109, docs/status/2026-12-20_02-52:110,
      docs/status/2026-12-20_02-52:111 and docs/status/2026-12-20_02-52:118).
- [ ] Harvest `2026-11-28_20-27` (5 items): one commit, verdicts on evidence — High, Documentation
      (docs/status/2026-12-20_02-52:107).
- [ ] Harvest `2026-12-02_09-22` (7 items) — High, Documentation
      (docs/status/2026-12-20_02-52:108).
- [ ] Harvest `2026-11-20_22-19` (8 items) — High, Documentation
      (docs/status/2026-12-20_02-52:109).
- [ ] Harvest `2026-11-19_21-17` (5) and `2026-11-23_20-17` (4) — High, Documentation
      (docs/status/2026-12-20_02-52:110).
- [ ] Harvest `2026-11-21_03-35` (4) and the five reports with one or two items — High, Documentation
      (docs/status/2026-12-20_02-52:111).
- [ ] Resolve #322 (the red battery and the unarchived reports) once the harvest rows above are done — Medium, Documentation
      (docs/status/2026-12-20_02-52:118).
- [ ] Evaluate knip adoption for the frozen public API surface.
      (also from docs/status/archived/2026-12-12_02-16:183,
      docs/status/archived/2026-12-10_21-10:164,
      docs/status/archived/2026-12-10_01-03:155,
      docs/status/archived/2026-12-15_08-05:162,
      docs/status/2026-12-09_02-27:197;
      docs/status/2026-12-18_16-39:129).
- [ ] Review nix-checker's 2 remaining info suggestions (cleaner diffs /
      nvfetcher).
      (also from docs/status/archived/2026-12-12_02-16:183,
      docs/status/archived/2026-12-15_08-05:162).
- [x] ~~On-demand sweeps now the gate is green: gitleaks, codespell, markdownlint.~~ done at `1a2fbc11`: gitleaks finds no secret (seven 2025 test fixtures are ignored by fingerprint) and codespell one typo; markdownlint NOT RUN, the repo has no config for it
- [x] Add `BUILDFLOW_NO_RESULT_CACHE=1` to the CI final-gate job
      (cache-masking defense). NOT PLANNED (decided 2026-12-14): there is
      no BuildFlow job in `.github/workflows/ci.yml` (its jobs are
      build-and-test, video-install, audit and format) and BuildFlow is a
      local tool here, so there is no final-gate job to set the variable in.
- [ ] Decide `docs/_archive/` policy — prune/move the archived reports or
      declare the archive permanent (harvested from the 2026-10-03
      toolchain-restore + 2026-08-21 phase-1 reports; lychee excluded only
      `website/` until 2026-12-14 and skips `docs/_archive` since, the
      storage-growth call does not exist yet).
- [ ] Dependabot: allow-list the `typescript-eslint-eslint` group so its
      PRs can actually build (other groups create unbuildable PRs)
      (docs/status/archived/2026-10-23_09-46:59).
- [x] Add a `website/video` CI install job — CI never runs `npm ci` there,
      which let the master lockfile rot for 9 days unnoticed
      (docs/status/archived/2026-10-23_09-46:104). DONE 2026-12-08 at `225c2bec`:
      the `video-install` job of `.github/workflows/ci.yml` installs there.
- [x] Pin pnpm via a file the daemon cannot rewrite — `packageManager`
      drift was missed by three sessions
      (docs/status/archived/2026-10-23_09-46:105). DONE 2026-12-14 at `afa08d28`:
      `package.json` pins `pnpm@12.9.0` with its integrity hash, and
      `test/unit/toolchain-guards.test.ts` fails when the pin is missing.
- [x] Retire `tsx` remnants: swap the typecheck runner to plain `tsc`
      (docs/status/archived/2026-10-23_09-46:126). DONE 2026-12-14 at `afa08d28`:
      `typecheck` runs `pnpm exec tsc`, `tsx` is gone from `package.json`,
      the comments that named it point at bun, and
      `test/unit/toolchain-guards.test.ts` fails when it comes back.
- [ ] Remove the dead `messageSchemas` state symbol — declared at `src/lib.ts:245,293`,
      referenced nowhere else (docs/status/archived/2026-07-22_05-58:181).
      (also from docs/status/archived/2026-12-15_08-05:164).
- [ ] **Move `bindingTargetKind()` next to the binding validators** — the
      helper sits in `src/minimal-decorators.ts` and belongs with
      `src/validation/binding-validator.ts` or `src/constants/binding-versions.ts`
      (docs/status/archived/2026-07-22_07-29:172).
- [ ] Trash `scripts/ns-test/` (113-byte scratch, not referenced; owner call).
      (also from docs/status/archived/2026-12-15_08-05:164).
- [ ] Dependabot automerge policy decision — enable green-CI + gates
      automerge for minor/patch + security groups, majors stay manual
      (docs/status/archived/2026-11-01_23-58:74).
      (also from docs/status/archived/2026-12-15_08-05:159).
- [x] CI gate: `pnpm audit` on the root workspace (currently manual only;
      the one advisory is the documented minimatch dismissal)
      (docs/status/archived/2026-11-01_23-58:73). DONE 2026-12-09 at `f297249b`: the
      `audit` job of `.github/workflows/ci.yml` runs `pnpm audit` on every
      push.
- [ ] CI check: fail when the lockfile's embedded root manifest disagrees
      with `package.json` — the drift class that bit twice
      (docs/status/archived/2026-11-01_23-58:75).
- [ ] Scheduled `pnpm outdated` report workflow so bumps arrive in batches
      (docs/status/archived/2026-11-01_23-58:76).
- [ ] **Run the docs battery in CI** — `docs-gates run` (freshness,
      audit-all, annotate, routing, cadence, stub, citations, stamps,
      vocabulary, agents) runs by hand only, so a red gate is seen only
      when someone runs it; audit-all and cadence have been red since
      2026-12-13. A per-push or scheduled job, non-blocking until the
      corpus drains (docs/status/2026-12-18_16-39:146).
- [ ] Branch protection review — direct master pushes are possible; decide
      if that stays (docs/status/archived/2026-11-01_23-58:77).
      (also from docs/status/archived/2026-12-15_08-05:159).
- [ ] Revisit `website/video` npm overrides on every hyperframes bump —
      floor pins can mask or conflict with newer trees
      (docs/status/archived/2026-11-01_23-58:65).
      (also from docs/status/archived/2026-12-15_08-05:159,
      docs/status/2026-12-09_02-27:204,
      docs/status/archived/2026-11-01_23-58:97).
- [x] ~~Refresh CONTRIBUTING.md commands/testing guidance from Bun/bun:test
      to pnpm + Vitest (Bun stays for coverage)~~
      (docs/status/archived/2026-07-22_03-46:268). DONE at `2bed48a7` (2026-12-18):
      the suite ran on vitest already; the repository guide and the website
      page now state what Bun runs, the website gate, the commit subject
      style and the staged release.
      (also from docs/status/archived/2026-12-15_08-05:163).
- [x] ~~Add an unknown-payload runnable example documenting the
      unconstrained-schema semantics (docs/status/archived/2026-08-22_00-17:100).~~
      DONE: `examples/unknown-payload` (2026-12-16), compiled by
      `pnpm run check-examples`.
      (also from docs/status/archived/2026-12-12_02-16:182).
- [ ] Refresh ROADMAP to the current era — Current State exists but no
      1.2.0-era mentions yet; upstream-watch section references #12105
      (docs/status/archived/2026-10-03_16-48:54,129).
      (also from docs/status/archived/2026-12-12_02-16:182,
      docs/status/archived/2026-12-10_21-10:163,
      docs/status/archived/2026-12-10_01-03:154,
      docs/status/archived/2026-07-22_07-29:160).
- [ ] github-voice skill: add the `test -s body` non-empty guard step to
      the posting procedure (repo: crush-config)
      (docs/status/archived/2026-10-03_16-48:135); also from docs/status/2026-12-18_16-39:136).
- [ ] Decide `global.out.css` policy (11-20 report g)3).
      (also from docs/status/archived/2026-12-15_08-05:160).
- [x] ~~Harmonize AGENTS pin wording (`^6.0.3` prose vs exact `6.0.3` manifest).~~
      DONE: no `^6.0.3` wording remains in AGENTS.md, CONTRIBUTING.md or
      README.md (checked 2026-12-15).
- [ ] Note or upstream: website `@astrojs/check` wants TS `^5||^6` while
      website pins TS 7 (Astro-side mismatch, pre-existing).
- [ ] Dependabot watch: config/lockfile divergence pattern recurred 2026-10-03
      (pnpm-update manifest drift); consider a daemon/preflight guard.
- [ ] Consider checkbox templates for ⏰ items so reports aren't the reminder
      system.
      ~~- [ ] Docs corpus sweep (2026-11-19): 272 unharvested open items across 99
      reports in `docs/status/` — harvest into TODO_LIST/ROADMAP or annotate
      resolved (docs-health ANNOTATE ritual), then archive per cadence
      thresholds (15 reports / 21 days, currently 99 / oldest 128d).
      `audit_max: 267` in `.docs-gates.json` is the ratchet pin (ratcheted
      from 272 the moment this row landed): NEVER raise it; every future item
      gets an inline verdict or a TODO_LIST/ROADMAP row, and the pin steps
      down as the corpus drains. Source: `docs-gates freshness . --audit-all`
      evidence.~~ done — the sweep ran 2026-11-19/20: 88 reports annotated item-by-item (every hash judge-verified), archived to `docs/status/archived/` with Live-remainder banners, audit_max ratcheted 267 → 11, full battery PASS
- [ ] Bump `go-finding` to v1.15.1 in `md-go-validator`'s flake.nix (repo:
      md-go-validator — the `ref = "v1.14.0"` pin lives THERE, so
      `nix flake update` here cannot move `website/flake.lock`'s 45-day-old
      `go-finding-src` follow; v1.15.0/v1.15.1 tags exist upstream, verified
      via `git ls-remote` 2026-11-19). Release md-go-validator, then
      `nix flake update md-go-validator` here + `nix flake check` both sides.
      Issue #323 (open) names `v1.16.0` as the latest release, so bump to
      that version or newer.
      (also from docs/status/archived/2026-12-12_02-16:169,
      docs/status/archived/2026-12-10_21-10:152,
      docs/status/archived/2026-12-10_01-03:142,
      docs/status/archived/2026-12-15_08-05:157,
      docs/status/2026-12-09_02-27:183;
      docs/status/2026-12-18_16-39:133).
- [x] CI tripwire: fail when `minimumReleaseAgeExclude` gains entries
      (docs/status/archived/2026-11-02_12-09:159). DONE 2026-12-14 at `afa08d28`:
      `test/unit/toolchain-guards.test.ts` fails on an entry, and vitest
      ignores `test/**/tmp-*.test.ts` scratch files.
- [x] **Add `tmp-*.test.ts` to `.gitignore` so that a scratch test cannot be
      committed by the daemon** — DONE 2026-12-19 at `cf0b8287`:
      `.gitignore` holds `test/**/tmp-*.test.ts` beside the output of the
      browser tests (the open half of
      docs/status/archived/2026-11-02_12-09:182; also from
      docs/status/2026-12-18_16-39:125).
- [ ] Replace the typed test counts in `FEATURES.md`/`ROADMAP.md` (stale at 1275) with a derived stat like `stats.ts`
      (docs/status/archived/2026-11-02_12-09:169).
      (also from docs/status/archived/2026-12-12_02-16:182,
      docs/status/archived/2026-12-15_08-05:146,
      docs/status/2026-12-09_02-27:196;
      docs/status/2026-12-18_16-39:144).
- [ ] Refresh `website/video` storyboard `270+` copy and the
      `04-receipt.html` counter (docs/status/archived/2026-11-02_12-09:163).
- [ ] Clean the dead `~/.npmrc` auth token line on the local machine
      (expired NPM_TOKEN remnant; the npmjs.com secret was deleted
      2026-11-19) (docs/status/2026-11-19_20-38:266).
      (also from docs/status/archived/2026-12-15_08-05:169;
      docs/status/2026-12-18_16-39:135).
- [ ] (repo: SKILLS) docs-health: add a writer-claims protocol to the
      sweep PROTOCOL template so parallel annotators never double-annotate
      (docs/status/2026-11-20_22-19:101); also from docs/status/2026-12-18_16-39:136).
- [ ] (repo: SKILLS) docs-gates: when annotate.go gains a dense-line mode,
      review the three dense-prose hand-rejoins in the archived corpus
      (docs/status/2026-11-20_22-19:119); also from docs/status/2026-12-18_16-39:136).

## Website QA & Brand Follow-ups (harvested 2026-11-19 from kept status reports)

- [x] Screenshot `/` at 1440 / 768 / 390 and store as review artefacts — DONE
      2026-12-19: the browsers came to the dev shell at `cf0b8287`, and
      `5f4dd82a` adds `pnpm run review:shots`
      (`website/scripts/review-screenshots.mjs`: 41 images at three widths,
      WebP copies under the ignored `website/test-results/review/`) and the
      first record, `docs/analysis/2026-12-19_website-review-in-a-real-browser/README.md`,
      with eleven images (docs/status/archived/2026-11-02_12-09:121).
      (also from docs/status/archived/2026-12-15_08-05:154;
      docs/status/2026-12-18_16-39:121).
- [x] Test the copy-button path with a mocked clipboard
      (docs/status/archived/2026-11-02_12-09:132). DONE 2026-11-23 at `f26950d0`:
      `website/tests/e2e/smoke.spec.ts` holds the test "copy button copies
      the emitted document" with a mocked clipboard.
- [x] **Verify the playground overlay editor in Safari/Firefox** — DONE
      2026-12-19 at `cf0b8287`: `website/tests/e2e/playground.spec.ts`
      drives the editor in webkit and firefox: typed input recompiles after
      the debounce, the backdrop follows the editor's scroll and height,
      the scrollbars are hidden (computed style), and errors, reset and
      the example chips work; negative proofs on the built chunk turn the
      test red (docs/status/archived/2026-11-04_00-04:119).
      (also from docs/status/archived/2026-12-15_08-05:154;
      docs/status/2026-12-18_16-39:120).
- [x] Document the `faq.mdx` MDX exception where the docs conventions live
      (docs/status/archived/2026-11-02_12-09:172). DONE 2026-12-12 at `19a5cec9`:
      the Content conventions section of `website/README.md` states it.
- [x] Generate a multi-size `.ico` fallback (16/32/48) next to
      `brand-mark.png` — Safari/legacy-tool coverage
      (docs/status/2026-11-04_17-42:122). NOT PLANNED (decided 2026-12-14):
      it conflicts with the standing policy of this owner's projects to
      support the latest evergreen browsers only; Safari 12.1 and later
      render the SVG favicon.
- [x] Review favicon manifest `id`/`scope` for PWA installability score
      (Lighthouse pass) (docs/status/2026-11-04_17-42:153).
      DONE (verified 2026-12-14): both fields are already in
      `website/public/manifest.json` (`"id": "/"` and `"scope": "/"`,
      both there since `5d110d13` of 2026-10-23), so there is nothing to
      change.
- [x] Calibrate Lighthouse budgets to measured scores and flip
      `website/lighthouserc.json` assertions from warn to error (the first
      CI runs calibrate; local NixOS shells have no Chrome)
      (docs/status/archived/2026-10-23_12-00:251). DONE 2026-12-14 at `3b2f66f7`
      and `b110324e`: accessibility, best practices, SEO and the two
      resource-size budgets are errors now; the performance score, LCP,
      CLS and TBT stay warnings because a CI runner is noisy; the 404 page
      is not judged on SEO. The Lighthouse run on `b110324e` passed.
- [x] **Verify the Playwright smoke suite green on its first CI run** — DONE
      2026-12-18: the first run (at `898220ea`, 2026-12-05) failed and the 39
      runs since passed; the last 40 runs on master are 39 success and 1
      failure. The row's second claim is false since 2026-12-18: a local
      NixOS shell launches all three engines with the packaged browsers
      (docs/status/archived/2026-10-23_12-00:249).
- [x] **Browser matrix in CI and in the dev shell** — DONE 2026-12-19 at `cf0b8287`:
      `website/playwright.config.ts` runs three projects (chromium, firefox,
      webkit), `playwright.yml` installs the three engines, the dev shell
      sets `PLAYWRIGHT_BROWSERS_PATH` to the browser builds of the flake
      input `nixpkgs-playwright`, and the configuration stops a run before
      the first test when a build is missing (proven with a wrong path).
      The two false statements are corrected (`AGENTS.md`, the header of
      `playwright.yml`). `@playwright/test` stays at 1.65.1 for it (the
      hold row in §Post-Merge Follow-ups). 33 tests pass in the dev shell
      (docs/status/2026-12-18_16-39:119 and :127).
- [x] **Content check of every documentation page that does not depend on
      section headings** — DONE 2026-12-19 at `5f4dd82a`: `check:content`
      (`website/scripts/check-page-content.mjs`) reads the inside of
      `div.sl-markdown-content` of every built page (`markdownContent` and
      `hasRenderedContent` in `website/src/lib/page-content.ts`) and fails
      when it carries neither text nor media; proven negative on a page
      emptied by hand; 22 pages, a step of the website `check`
      (docs/status/2026-12-18_16-39:128).
- [x] JSON-LD remaining scope: TechArticle + BreadcrumbList on docs pages
      (FAQPage and HowTo shipped 2026-11-23)
      (docs/status/archived/2026-10-23_12-00:258-253). DONE 2026-12-18 at `c583bf77`:
      `website/src/components/Head.astro` (Starlight head override) adds a
      `TechArticle` and a two-item `BreadcrumbList` to every documentation
      page; the FAQ and the quick start keep their own data and get the
      breadcrumb. Locked by `test/unit/doc-structured-data.test.ts`, by
      `pnpm run check:ld` over the built pages and by a Playwright test.
- [x] **Package-manager tabs on install snippets** — DONE 2026-12-18 at
      `eb77d84a`: six pages (`getting-started/installation`,
      `getting-started/quick-start`, `getting-started/migration`,
      `guides/mixing-with-openapi`, `guides/split-schemas`,
      `reference/import-cli`) render every command that installs or runs a
      published package with `PackageManagers` from
      `starlight-package-managers`, one tab each for npm, pnpm, yarn and
      bun, the chosen tab persisted across pages; the pages about this
      repository stay in pnpm. Locked by
      `test/unit/package-manager-tabs.test.ts`
      (docs/status/archived/2026-10-23_12-00:265).
      (also from docs/status/archived/2026-12-12_02-16:173,
      docs/status/archived/2026-12-10_21-10:155,
      docs/status/archived/2026-12-10_01-03:146,
      docs/status/archived/2026-12-15_08-05:165,
      docs/status/2026-12-09_02-27:189).
- [x] **"Copy page as Markdown" button** — DONE 2026-12-18: every documentation
      page has a "View as Markdown" link and a "Copy as Markdown" button next
      to its title (`website/src/components/PageTitle.astro`,
      `PageActions.astro`); the text is the page's section of
      `llms-full.txt`, written by `website/scripts/write-page-markdown.mjs`
      (docs/status/archived/2026-10-23_12-00:266).
      (also from docs/status/archived/2026-12-15_08-05:165,
      docs/status/2026-12-09_02-27:189).
- [x] **"Was this page helpful?" widget opening a prefilled issue** — DONE 2026-12-18
      (`PageFeedback.astro`; docs/status/archived/2026-10-23_12-00:267).
      (also from docs/status/archived/2026-12-15_08-05:165).
- [x] ~~Reduce llms.txt anchor noise — "Section titled" spam in the llms
      output; try starlight-llms-txt `customSelectors`
      (docs/status/archived/2026-10-23_14-13:207).~~ done at `15500b1a` and
      `f65a3c22` (2026-12-15): `customSelectors: { all: [".sl-anchor-link"] }`
      in `astro.config.mjs`, and the website gate fails when an anchor
      reaches an LLM file (`check:llms`).
- [x] **Check the import reference page in `llms-full.txt`** — DONE 2026-12-18:
      the built file at `63047b2e` holds the section where the navigation
      puts it (after Emitter options, before Examples), 308 lines with 5
      tables and 48 table rows (C23 of the 2026-12-06 plan; the Lighthouse
      budgets half of C23 is done at `3b2f66f7` and `b110324e`;
      docs/status/2026-12-09_02-27:190).
- [ ] Visual QA of `guides/mixing-with-openapi` in a real browser; fix
      rendering/analytics gaps (docs/status/archived/2026-10-03_13-58:262).
      (also from docs/status/archived/2026-12-15_08-05:165;
      docs/status/2026-12-18_16-39:122).
- [x] og:image / social card refresh for the new guide (fleet review
      follow-up) — DONE 2026-12-19 at `5f4dd82a`: every documentation page
      has its own social card (`website/src/pages/og/[...slug].ts`, one
      image per page under `dist/og/`), and the review of that day fixed
      the card of the mixing guide, which cut its last description line
      (`cardDescription` in `website/src/lib/social-card-text.ts`); the
      card is in the review record
      (docs/status/archived/2026-10-03_13-58:269).
      (also from docs/status/archived/2026-12-15_08-05:165;
      docs/status/2026-12-18_16-39:123).
- [ ] CI deploy workflow for the website (Phase 7 build+deploy,
      FIREBASE_SERVICE_ACCOUNT secret) — needs a Lars decision
      (docs/status/archived/2026-10-04_03-00:97).
      (also from docs/status/archived/2026-12-15_08-05:160;
      docs/status/2026-12-18_16-39:141).
- [ ] /guides index still 404s — add an overview page or redirect
      (design call open) (docs/status/archived/2026-10-04_03-00:68).
      (also from docs/status/archived/2026-12-15_08-05:156).
- [x] Update `website/README.md` pages/ listing: drop the manual llms.txt
      endpoints line, document `starlight-llms-txt` plugin generation
      (docs/status/archived/2026-10-23_14-13:216). DONE 2026-12-12 at `19a5cec9`:
      `website/README.md` no longer lists llms.txt endpoints under pages
      and states that the `starlight-llms-txt` plugin generates them.
- [ ] Spectral runtime proof: run `spectral lint` (CLI >= 6.17.0, extends
      `spectral:asyncapi`) against an emitted 3.1.0 document and date-stamp
      the result in the AGENTS.md gotcha
      (docs/status/archived/2026-11-03_23-45:91).
      (also from docs/status/archived/2026-12-15_08-05:166).
- [ ] Decide + reconcile the "Spectral, at best" comparison copy across the
      landing row, ComparisonSection, and the demo-video captures (schema
      validation parity concession vs workflow framing; one commit)
      (docs/status/archived/2026-11-03_23-45:92).
      (also from docs/status/archived/2026-12-15_08-05:166).
- [x] **Deploy observability**: `scripts/check-live-headers.mjs` asserting
      status + `Cache-Control` + one content marker per URL class (`/`,
      `/faq/`, `/_astro/*`, `/js/*.js`, `/playground/engine.js`), wired as
      the final deploy step — DONE 2026-12-18 at `90097a11` (2026-12-14):
      the script exists, `pnpm run check:headers` is the last step of the
      deploy app in `flake.nix`, and `SKIP_CHECK=1` skips it
      (docs/status/archived/2026-11-02_12-09:98).
- [x] ~~Hero contract tests: adversarial highlighter fixtures (quoted keys, `#` inside strings, block scalars) and a DOM test that `data-copy-target` text equals `heroAsyncAPI` (docs/status/archived/2026-11-02_12-09:149).~~ done at `37cabf52`
- [x] Document the hero-fixture generate-and-lock rule in
      `website/README.md` contribute-a-sample workflow
      (docs/status/archived/2026-11-02_12-09:171). DONE 2026-12-12 at `19a5cec9`:
      the Content conventions section of `website/README.md` states it.
- [ ] **Vendor the website fonts or let the OG image render fail soft** (M):
      the website build downloads fonts at build time
      (`fontProviders.google()` for Space Grotesk and
      `fontProviders.fontsource()` for JetBrains Mono in
      `website/astro.config.mjs`; `api.fontsource.org` redirects to
      `cdn.jsdelivr.net`), so a DNS failure of that name fails the build.
      It broke a local build on 2026-12-12 (reported by the session of that
      day), and the Lighthouse job failed three runs on 2026-11-23. Vendor
      the fonts or make the OG image render fail soft, with the website gate
      still passing.
- [ ] **Executable coverage for the playground client script** (M): the
      browser tests of `website/tests/e2e/playground.spec.ts` (2026-12-19,
      chromium, firefox and webkit) run the example chips, the 350 ms
      debounce, the diagnostics rendering, the scroll sync and the lazy
      engine load; still unrun are the stale-sequence guard, the copy
      fallback and the engine-load failure message, and the playground
      wiring suite still finds the root with a literal line break of
      `PlaygroundSection.astro`. Add specs for the three, and
      record the outcome in the agent memory
      (docs/status/2026-11-04_00-04 section f, items 2, 3, 22, 41 and 43).
      (also from docs/status/archived/2026-12-15_08-05:167).
- [ ] **Bundle the four public scripts and lock their data attributes** (M):
      `header.js`, `copy-code.js`, `animations.js` and `theme-init.js` still
      sit unhashed and untypechecked in `website/public/js/`; bundle them the
      way the editor script is bundled and lock the data attributes each one
      reads (docs/status/2026-11-04_00-04 section f, items 9, 10 and 29).
      (also from docs/status/archived/2026-12-15_08-05:167).
- [ ] **Generate the playground size copy from the build** (S):
      `PlaygroundSection.astro` still says "~310 KB gzipped" by hand; derive
      it from the built engine the way `website/src/data/stats.ts` derives
      its numbers (docs/status/2026-11-04_00-04 section f, item 18).
      (also from docs/status/archived/2026-12-15_08-05:167).
- [ ] **Raster maskable PNGs (192/512) for `manifest.json`** — the manifest lists two SVG icons only (`favicon.svg` and `favicon-maskable.svg`, both `sizes: any`) and `website/public/` holds no PNG beside `brand-mark.png`; Android install prompts are the surface at stake, and the `.ico` was declined on 2026-12-14 under the evergreen-only policy, so the owner has to say if install prompts on Android are a target (docs/status/2026-11-04_17-42:123).
- [ ] **Favicon cache-busting** — the start page links `/favicon.svg` with no version (in the head of `website/src/layouts/`), and browser favicon caches outlive a deploy; add a content hash to the link (docs/status/2026-11-04_17-42:127).
- [ ] **Legacy teal accent: owner question, then sweep** — the sweep ran on 2026-12-19: `#14b8a6`, `#2dd4bf` and `#0f766e` live on as the accent variables in `website/src/styles/global.css` and `website/src/styles/starlight.css`, and `website/public/manifest.json` keeps `theme_color` `#14b8a6`; the owner's second question of the favicon report is if teal remains (docs/status/2026-11-04_17-42:156).
- [ ] **Annotate ADR 0002 Decision 6** — add the raster QA renders (16, 32 and 192 pixels) as evidence to Decision 6 of `docs/adr/0002-brand-identity-and-asset-pipeline.md`; the decision names no evidence today and no QA render is committed, and the status of the ADR waits for the trademark decision tracked in the Release section (docs/status/2026-11-04_17-42:158).

## Test-Suite Integrity (residual)

- [ ] Property-suite generator breadth — generators now cover model→model
      refs, arrays with min/maxItems, enums, and constraint ordering, but
      unions of models, inheritance, generics, and channel parameters are
      still only covered by the compliance suite. Consider extending
      `specArbitrary` in `test/property/emitter-properties.test.ts`.
      (also from docs/status/archived/2026-12-15_08-05:168,
      docs/status/2026-12-09_02-27:184).
- [x] ~~Negative-proof pass for e2e + P7/P8: mutate one expectation, see red (docs/status/2026-11-19_21-17_ci-alerting-test-seeds-and-1.2.0-publish-incident.md:183).~~ done at `0b189d64`: each mutation made its test red, and the two e2e files that validated nothing now do
- [x] ~~Order-asserting variant for P8 (or document the suite is sorted-by-design) (docs/status/2026-11-19_21-17_ci-alerting-test-seeds-and-1.2.0-publish-incident.md:184).~~ done at `0b189d64`: the operation lists the variants in declaration order
- [x] ~~Watch the coverage-average trend (96.9% and drifting) (docs/status/2026-11-19_21-17_ci-alerting-test-seeds-and-1.2.0-publish-incident.md:189).~~ NOT-DO as a standing task: the gate prints the average on every run (96.1% on 2026-12-14), `FEATURES.md` states it once, and the floor stays 75% per file
- [x] ~~Intrinsic-output hardening tests: golden lock for unknown/nullable unions, e2e never/void mapping tests, AJV negative `type: null` tests (docs/status/archived/2026-08-22_00-17:86-93).~~ done at `0b189d64`: `test/golden/intrinsic-mappings.expected.yaml` and `test/compliance/instance-validation.test.ts`
- [x] ~~Lock the diagnostic-code count with a unit test — `src/lib.ts`
      diagnostics registry otherwise grows silently
      (docs/status/archived/2026-10-03_13-58:244).~~ DONE:
      `test/unit/diagnostic-count.test.ts` locks the total, the severity
      split and the code shape (last updated `d99d3ea5`, 2026-12-14).
- [x] **Type-mapping tests for enum arrays (`Status[]`) plus `Map<T>` /
      `Set<T>` stdlib shapes** — DONE 2026-12-18: enum arrays and
      `Record<Status>` are locked since `405f4788` (2026-12-13) in
      `test/compliance/type-mapping-completeness.test.ts`; the `Map<T>` /
      `Set<T>` half is a false premise, the TypeSpec standard library
      declares neither type, and a template a user declares is a generic
      model like any other
      (docs/status/archived/2026-08-06_20-06:212).
      (also from docs/status/archived/2026-12-12_02-16:178,
      docs/status/archived/2026-12-10_21-10:160,
      docs/status/archived/2026-12-10_01-03:151,
      docs/status/archived/2026-12-15_08-05:168).
- [x] End-to-end test importing `@lars-artmann/typespec-asyncapi/shared`
      from built `dist/` via the package exports map — current tests
      import from `src/` only (docs/status/archived/2026-08-05_18-14:75).
      DONE 2026-12-13 at `422cf662`: `test/integration/shared-subpath-export.test.ts`
      installs the built package into a throwaway consumer project, imports
      the shared entry through the exports map and generates schemas with
      it; the test is skipped when `dist/` is not built.
- [ ] Extend the mixed-ownership property suite to cover the http-route
      fallback path (docs/status/archived/2026-10-03_13-58:282).
- [ ] Integration test running BOTH emitters' outputs through AJV in one
      program (docs/status/archived/2026-10-03_13-58:285).
- [x] **Negative tests for `@operationId`/`@messageId` empty strings and
      invalid special characters** — DONE 2026-12-18 at `9db4ae14`
      (2026-12-13): `test/integration/operation-message-id.test.ts`
      (docs/status/archived/2026-07-22_20-09:144).
- [ ] Consolidate duplicated compileAndGetDoc-style helpers into one
      shared test utility (docs/status/archived/2026-07-22_17-57:94).
- [ ] Golden files as vitest file snapshots: eight tests under `test/golden/`
      read their `*.expected.yaml` by hand and compare parsed YAML, and
      `scripts/regenerate-golden.ts` rewrites only
      `test/realworld/golden/livesession-xyd.json`. `toMatchFileSnapshot`
      with `vitest run -u` would lock the text and give one update path;
      check first which files are abridged by hand.
      (also from docs/status/archived/2026-12-15_08-05:155).
- [x] ~~Audit all `extractValue`/`refOrFallback` consumers for in-place
      mutation of framework-interned schemas
      (docs/status/archived/2026-08-22_00-17:84).~~ DONE (2026-12-16): two mutation
      sites only, `declareSchema` on a fresh container and
      `propertyToSchema` on a shallow clone; every consumer of
      `extractValue` places its result into a fresh container. Locked by
      "keeps a property's constraint and doc to itself when the type is
      shared" (`test/compliance/type-mapping-completeness.test.ts`).
      (also from docs/status/archived/2026-12-12_02-16:179,
      docs/status/archived/2026-12-10_21-10:161,
      docs/status/archived/2026-12-10_01-03:152).
- [x] ~~Root-cause the transient `bun test` / vitest exit-with-zero-failures
      (suspected worker/coverage race; last observed 2026-09-13 once in
      `vitest run test/golden/` — immediate re-run passed). The defensive
      `rm -rf coverage` already exists in `test:coverage`; needs a captured
      failing run to diagnose.~~ NOT-DO pending evidence (2026-12-15): the
      pattern has not been reported since 2026-09-13, and
      `scripts/coverage-run.ts` keeps the log of every unhealthy coverage
      attempt under `coverage/flake-logs/` (three real failures were
      captured there on 2026-12-15). Re-open when a captured log shows a
      run that exits 0 with failing tests.

- [ ] Probe a numeric `info.version` and a scalar payload that goes through
      `$ref`: file an issue or fix it (C28.3 of the 2026-12-06 plan; also from
      docs/status/archived/2026-12-12_02-16:179,
      docs/status/archived/2026-12-10_21-10:161,
      docs/status/archived/2026-12-10_01-03:152,
      docs/status/2026-12-09_02-27:195;
      docs/status/2026-12-18_16-39:126).
- [ ] **Probe the two fallback branches of the schema emitter** — (1)
      whether any test reaches the final `return {}` of `typeToSchema` in
      `src/schema-emitter.ts`; (2) whether the `{ type: "string" }` item of
      `indexedModelSchema` (a model whose indexer has no value) is reachable.
      Delete what is unreachable or lock it with a test
      (docs/status/archived/2026-12-15_08-05:150 and :151).
- [ ] **Cover or remove the uncovered fallback branch of
      `src/builders/cross-emitter-validation.ts`** — the review finding of
      Gunnar that the 2026-12-15 report lists without an issue; the other
      finding of that review became #359
      (docs/status/archived/2026-12-15_08-05:144).

## Tooling / Environment

- [ ] vtsls still serves stale inferred-project diagnostics for `test/`
      after restart in some sessions; `test/tsconfig.json` (added 2026-09-13)
      scopes tsserver correctly for workspace editors — trust
      `tsc -p tsconfig.test.json` meanwhile (see AGENTS.md).
- [x] CI: add the nix/treefmt format check — the 2026-11-18 session's
      format debt was invisible to CI (docs/status/2026-11-19_20-38:240).
      DONE 2026-12-09 at `f297249b`: the `format` job of
      `.github/workflows/ci.yml` builds the treefmt check.
- [ ] **Drift guard for the generated website statistics** (S):
      `pnpm run verify` must fail when `website/src/data/stats.ts` differs
      from what `website/scripts/sync-stats.mjs` regenerates; the file sat
      stale at 42 diagnostic codes for days
      (docs/status/archived/2026-12-12_02-16 section f, item 26).

- [ ] **Remove the finished scratch worktrees under `~/.cache/worktrees/`**
      once nothing unlanded sits in them. State on 2026-12-15: `tsa-csswhat`,
      `tsa-c12`, `tsa-changelog` and `tsa-332` are gone; `tsa-int` stands at
      master and holds the gate script; `tsa-c13` and `tsa-355` are in use;
      one more directory there is not registered as a worktree (its name is
      in the dated note of the 2026-12-12 report). The `tc-*` directories
      are older and not this project's workers. State on 2026-12-17:
      `tsa-c13`, `tsa-355`, `tsa-345`, `tsa-c17`, `tsa-c34` and `tsa-21` are
      gone too; `tsa-322`, `tsa-agents-probe` and `tsa-int` remain
      (also from docs/status/archived/2026-12-12_02-16:165).
- [ ] **Trash the scratch of 2026-12-08 under `.cache/probes/`** — in the
      main checkout: the lint roots (`lintroot/`), the copy of two `dist`
      files (`dist-backup/`) and the gate wrapper with its logs; the
      preflight script that makes them needless exists since `acb4a781`.
      State on 2026-12-18: both directories are still there (read with
      `ls`; nothing was removed; docs/status/2026-12-09_02-27:203).
- [ ] **Split the pre-commit hook into a fast slice** — `.husky/pre-commit`
      runs the full `pnpm run verify` gate (two minutes), so every commit
      skips it with `--no-verify`; a lint-staged-style slice (typecheck of
      the changed sources, the tests of the changed files) would protect
      again (docs/status/archived/2026-11-01_23-58:126).

## Release Hardening (harvested 2026-09-30 from post-1.0 status report)

- [ ] **Branch protection on master requiring green CI** — the Dependabot
      "21 updates" PR failed its own CI (frozen-lockfile mismatch) and was
      merged anyway; master CI then stayed red 09-24 → 09-30 (5 runs) until
      the v1.0.0 release work fixed the lockfile. GitHub settings change, ~10
      min.
- [x] **Release preflight script** (`scripts/release-preflight`) — DONE at
      `acb4a781`: `pnpm run release:preflight` runs eight checks in order
      (clean tree, master equal to `origin/master`, `typescript` exactly
      6.0.3 in both manifests, tag absent, lockfile equal to the manifests,
      `pnpm audit` clean, `npm ci` in `website/video`, then the full gate,
      `check-examples` and the website check) and stops at the first
      failure. It passed before the 1.5.0 tag on 2026-12-15.
- [ ] **Track typescript-eslint#10940 → un-pin deliberately** — typescript
      (^6.0.3) and typescript-eslint (8.70.x) must be un-pinned TOGETHER in
      one PR when TS 7 support lands; decline Dependabot bumps of either
      until then (8.71.0 hard-blocks TS 7).
      (also from docs/status/archived/2026-12-12_02-16:181).
- [ ] **Website 1.0 truth-sync** — `website/src/content/docs/changelog.md`
      ("Current status") still tells the beta story; full docs-content pass
      for 1.0.
- [ ] **Announce 1.0.0** (XYD thread / TypeSpec community) — sequencing
      question open: announce now vs bundle with the #2463 proposal (see
      `docs/status/2026-09-30_04-39_POST-1.0.0-RELEASE-STATUS.html` §G).
- [ ] **Daemon guard for toolchain files** — auto-commits of
      package.json/tsconfig/pnpm-lock.yaml should pass at least a build
      before committing (the TS 7 drift entered via a 151-file auto-commit).
      (also from docs/status/archived/2026-12-10_21-10:174).
- [ ] **Provenance verification instructions in README** — how consumers
      verify the npm attestation.
- [ ] **`release/1.2.0` branch and the release-branch convention** — the branch still exists on origin at `fe0078bf`: the exact v1.2.0 tree plus the staged workflow, because the workflow embedded in tag `v1.2.0` still reads the deleted `NPM_TOKEN`, a graft that only a tag from before trusted publishing requires; no keep-or-delete decision is written down, no rule says when to cut a release branch, and the agent memory does not mention the branch (docs/status/2026-11-21_07-33:109, :141, :152 and :153).
- [ ] **Smoke-test a published release and wire it as `verify-release`** — nothing proves a published version after it is live: `scripts/release-preflight.ts` runs before the tag and `.github/workflows/` has no verify-release workflow; write the script that installs a published version into a throwaway project, compiles a fixture and runs the AsyncAPI parser on the output (item 6 of the report section), dispatch it per version, and add it to the Releasing list of `CONTRIBUTING.md` as a mandatory step (docs/status/2026-11-21_07-33:111 and :112 and :137).
- [ ] **Attestation URL in the release notes** — `.github/workflows/finalize-release.yml` builds the notes from the CHANGELOG section only, and the notes of v1.3.0 and v1.4.1 carry no attestation URL (read on 2026-12-19); decide if consumers get the provenance attestation link there (docs/status/2026-11-21_07-33:147).

## Upstream Adoption (from 2026-09-13 plan)

Source of truth for this track:
`docs/planning/2026-09-13_13-48_SUPERB-UPSTREAM-ADOPTION-PATH.md`
(analysis: `docs/analysis/upstream-merge-into-microsoft-typespec.md`).
P4/P5 migration tasks stay in the plan (gated on a YES) until D1 resolves.

- [ ] **Baseline evidence snapshot** — verify gate green, exact test/coverage
      counts, pinned versions; blocks the proposal (T01).
- [ ] **Draft + post decision-forcing proposal on microsoft/typespec#2463**
      — evidence, differentiators, scope offer A(full)/B(minimal 3.1 core),
      maintenance commitment, direct question; `verify-before-filing` +
      `github-voice` passes before posting; ping bterlson/mikekistler/
      timotheeguerin + mario-guerra/fmvilas (T02-T03).
      (also from docs/status/archived/2026-12-12_02-16:186,
      docs/status/archived/2026-12-10_21-10:167,
      docs/status/archived/2026-12-10_01-03:158,
      docs/status/archived/2026-12-15_08-05:157,
      docs/status/2026-12-09_02-27:200;
      docs/status/2026-12-18_16-39:137).
- [ ] **14-day response watch → D1 verdict** — day-7 follow-up if silent,
      day-14 decision routes P4 (yes) or fallback (no) (T04).
      (also from docs/status/archived/2026-12-12_02-16:187,
      docs/status/archived/2026-12-10_21-10:168,
      docs/status/archived/2026-12-10_01-03:159,
      docs/status/2026-12-09_02-27:201).
- [x] **Verified comparison vs `tsp-asyncapi`** — install both, compile same
      specs, AJV both outputs against AsyncAPI 3.1; factual tone only (T05).
      DONE 2026-12-14 at `612c1f96`: the evidence record
      `docs/analysis/2026-12-13_tsp-asyncapi-comparison-evidence.md` states
      what each emitter does and where it was read or run (six specs compiled
      with both emitters, every document validated with AJV and the official
      parser); the README, landing page, FAQ and related-tools pages were
      corrected from it (`b4732e3a`, `4753aa61`, `2d10148e`, `10eb4a75`).
- [ ] **Killer demo spec + annotated output** — kafka + polymorphism +
      versioning + split-schemas; Studio render (T06, video T07 optional).
      (also from docs/status/archived/2026-12-12_02-16:187;
      docs/status/2026-12-18_16-39:138).
- [ ] **Pre-alignment dry-run (scratch branch, merge nothing)** —
      `gen-extern-signature` over 30 decorators, `library-linter`,
      `api-extractor`; produce remediation memo (T12, coverage memo T13).
- [ ] **typespec.io third-party listing** — the "no" fallback; PR/issue to
      their docs (T10, README section T11).
      (also from docs/status/archived/2026-12-12_02-16:187;
      docs/status/2026-12-18_16-39:138).
- [ ] **Release/upstream interplay** — flipped 2026-09-30: ship v1.0.0
      FIRST, then post the proposal ("adopt a proven 1.0" beats "beta seeking
      verdict"). Do not block the tag on D1.

Post-release (feeds 0.3.1/0.4.0): docs site, v0.4.0 direct-AST spike +
memo, openapi3 EFv2-migration watch. See
`docs/planning/2026-08-21_09-04_SUPERB-v0.3.0-CLEAR-WINNER.md`
Phases 4-5 and ROADMAP.md.
