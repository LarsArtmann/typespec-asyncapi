## Why

The import CLI shipped in 1.4.0, but no example under `examples/` shows the adoption path it is meant for: import an existing document, compile the result, and compare the re-emitted contract with the original.

## Proposal

- [ ] Add `examples/imported-spec/` with a small AsyncAPI 3.1 document, the imported `main.tsp`, and a README that walks the import, `tsp compile`, and the diff.
- [ ] Wire it into `pnpm run check-examples`.

## To verify

`pnpm run check-examples` lists and validates the new example.

---

💘 Generated with Crush
