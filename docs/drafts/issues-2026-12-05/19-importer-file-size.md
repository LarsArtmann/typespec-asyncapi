## Symptom

`src/importer/schema-adapter.ts` has 392 lines and `src/importer/graph.ts` has 388 (1.4.0, `aa5191c4`), eight lines under the oxlint `max-lines` limit of 400. The next feature in either file trips the gate.

## Proposal

- [ ] Split `schema-adapter.ts` into schema projection and annotation, and `graph.ts` into channel and message emission, before the open importer changes (#316, #319) land.

## To verify

Both files stay under the limit with room to spare, and `pnpm run verify` stays green.

---

💘 Generated with Crush
