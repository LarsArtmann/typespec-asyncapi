## Symptom

- The "Dependabot Updates" job for `/website/video` fails on every master push with `pull_request_exists_for_latest_version` for `ws` 8.23.1 (most recent run 47556312254 on `898220ea`, and each earlier one since 2026-11-19).
- Three update PRs are open: #308 (`ws` 8.22.0 to 8.23.1 in `/website/video`, checks green), #299 (`hyperframes` 0.9.6 to 0.10.4 in `/website/video`, checks green) and #309 (minor-and-patch group, 21 updates, `build-and-test` fails).
- #309 fails in lint: typescript-eslint 8.74.0 reports `getDiscriminatedUnionFromInheritance is deprecated. Use getDiscriminatedUnionFromInheritance(program, type, discriminator)` at `src/builders/operation-discovery.ts:77` (run 47458004935).

## Root cause (source)

- An open Dependabot PR for the latest `ws` makes the next update job report an error instead of doing nothing.
- `src/builders/operation-discovery.ts:77` calls the compiler API with the deprecated two-argument form.

## Fix

- [ ] Merge or close #308 and #299. Run `cd website/video && npm ci` after merging; CI does not exercise that install.
- [ ] Switch `operation-discovery.ts` to the three-argument form, then let #309 rerun.
- [ ] Before merging #309, confirm `website/package.json` still pins `typescript` 6.0.3; `astro check` refuses TypeScript 7.

## To verify

The next "Dependabot Updates" run for `/website/video` is green and #309's `build-and-test` passes.

---

💘 Generated with Crush
