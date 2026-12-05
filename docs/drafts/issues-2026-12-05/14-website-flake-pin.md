## Symptom

The website flake pins its `go-finding-src` input to `v1.14.0`: `website/flake.lock` holds rev `a3d22d10` for that ref, last changed on 2026-11-19. The latest release of `LarsArtmann/go-finding` is `v1.16.0` (published 2026-11-22).

## Fix

- [ ] Bump the input to `v1.16.0`.
- [ ] Update `website/vendorHash.nix` if the vendor hash changes.
- [ ] Run `pnpm --filter typespec-asyncapi-website run check`.

## To verify

`website/flake.lock` shows `v1.16.0` and the website gate passes.

---

💘 Generated with Crush
