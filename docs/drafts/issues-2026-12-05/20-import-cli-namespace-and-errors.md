## Symptom

Probed on 1.4.0 (`aa5191c4`), each case with its own output directory:

| Input                   | Exit | Output                                                                       |
| ----------------------- | ---- | ---------------------------------------------------------------------------- |
| `--namespace 1abc`      | 0    | no message; the generated file contains `namespace Service_1abc;`            |
| missing file            | 1    | `typespec-asyncapi-import: ENOENT: no such file or directory, open '<path>'` |
| a directory as `<path>` | 1    | `typespec-asyncapi-import: EISDIR: illegal operation on a directory, read`   |
| unreadable file         | 1    | `typespec-asyncapi-import: EACCES: permission denied, open '<path>'`         |
| 64 random bytes         | 1    | a five-line YAML parser message that echoes the raw bytes into the terminal  |

An explicit `--namespace` is rewritten without a warning, so the user learns the real namespace only from the generated file. The file errors carry Node's errno text, and the binary input is echoed.

## Root cause (source)

`src/importer/source.ts:57` `Names.allocate` normalizes the name and `src/importer/cli.ts:57` passes it through without reporting the rewrite. `src/importer/cli.ts:91` prints `error.message` for every error that is not an importer error. `src/importer/input.ts:66` forwards the YAML parser message unchanged.

## Fix

- [ ] Report a rewritten `--namespace` with the `normalized-value` warning the CLI already prints for other rewrites, or reject names that are not identifiers.
- [ ] Map `ENOENT`, `EISDIR` and `EACCES` to one sentence each that names the path and the fix.
- [ ] Print the YAML parser message without the raw input bytes.

## To verify

Each case in the table prints one line that names the input and the fix; `test/importer/cli.test.ts` covers them.

---

💘 Generated with Crush
