## Symptom

`pnpm audit` on 1.4.0 (`aa5191c4`) reports 4 vulnerabilities (1 low, 3 high) next to 17 ignored ones:

| Advisory            | Package                      | Path                              | Patched     |
| ------------------- | ---------------------------- | --------------------------------- | ----------- |
| GHSA-xm6h-2993-3ch9 | `tar`                        | `@typespec/compiler > tar`        | `>=8.0.0`   |
| GHSA-9hmx-4f52-v64x | `tar`                        | `@typespec/compiler > tar`        | `>=8.0.0`   |
| GHSA-9239-v992-p74f | `tar`                        | `@typespec/compiler > tar`        | `>=8.0.0`   |
| GHSA-3924-r96c-gp9w | `minimatch` 11.0.6 to 11.0.9 | `@eslint/js > eslint > minimatch` | `>=11.0.10` |

## Root cause (source)

- node-tar 7.x is reached only through the `tsp install` download in `@typespec/compiler`. An override to tar 8 is impossible: tar 8 dropped the `tar/extract` subpath the compiler imports and every example failed with `ERR_PACKAGE_PATH_NOT_EXPORTED`. The 17 entries in `auditConfig.ignoreGhsas` in `package.json` document that dismissal; these three advisories are newer than the list.
- `pnpm-workspace.yaml` pins the in-major floor `"minimatch@^10": "^11.0.9"`; the patch is 11.0.10.

## Fix

- [ ] Add the three tar GHSA IDs to the documented dismissal (same reachability, same reason) and keep the entry as belt-and-braces.
- [ ] Raise the minimatch override floor to `^11.0.10` once that version has passed the 24-hour `minimumReleaseAge`.
- [ ] Revisit when the compiler bumps tar.

## To verify

`pnpm audit` reports zero live advisories on master.

---

💘 Generated with Crush
