## Symptom

`typespec-asyncapi-import --help` lists `--output-dir`, `--namespace` and `--help` only (1.4.0, `aa5191c4`). Nothing prints the CLI's version, so a bug report cannot state which build produced an output.

## Root cause (source)

The `parseArgs` options in `src/importer/cli.ts:42` to `:47` declare `help`, `output-dir` and `namespace`.

## Fix

- [ ] Add `--version` that prints the package version.
- [ ] Add the row to the Options table in `website/src/content/docs/reference/import-cli.md`; `test/importer/cli-reference.test.ts` locks that table to `--help`.

## To verify

`typespec-asyncapi-import --version` prints the package version and exits 0; the drift test passes.

---

💘 Generated with Crush
