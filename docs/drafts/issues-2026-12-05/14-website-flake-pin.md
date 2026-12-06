## Symptom

The website build's go-finding input is two releases old. `website/flake.nix` takes `md-go-validator` as an input, and that flake declares `go-finding-src` at `v1.14.0`: `website/flake.lock` holds rev `a3d22d10` for it, last changed on 2026-11-19. The latest release of `LarsArtmann/go-finding` is `v1.16.0` (published 2026-11-22). `nix flake update` in this repository cannot move the pin, because the input belongs to `md-go-validator`.

## Root cause (source)

`website/flake.lock`: the `go-finding-src` node is an input of the `md-go-validator` node, not of the root flake. `md-go-validator`'s latest release is `v0.3.0` (2026-06-18); the bump needs a change and a release there first.

## Fix

- [ ] In `LarsArtmann/md-go-validator`: bump `go-finding-src` to `v1.16.0` and release.
- [ ] Here: `nix flake update md-go-validator`, update `website/vendorHash.nix` if the hash changes, run `pnpm --filter typespec-asyncapi-website run check`.

## To verify

`website/flake.lock` shows `v1.16.0` for `go-finding-src` and the website gate passes.

---

💘 Generated with Crush
