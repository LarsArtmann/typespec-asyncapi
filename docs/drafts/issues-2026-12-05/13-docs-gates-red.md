## Symptom

The docs-gates battery (docs-health) is red on master. On 2026-11-28 at `3e8eeb31` (judge `bfdefba`) freshness and audit-all failed with 92 unharvested open items in 15 unarchived reports against the `audit_max: 0` pin in `.docs-gates.json`, and cadence failed with ARCHIVE-OVERDUE, oldest 24 days. Since then six more reports landed in `docs/status/` (2026-11-28 to 2026-12-05); 21 reports are unarchived today (counted 2026-12-05) and none was harvested. The last recorded green run is 2026-11-23.

## Why

`audit_max` is a ratchet pin: every unharvested item needs an inline verdict or a TODO_LIST/ROADMAP row, then the pin steps down. The cause of the red run is not investigated (doc drift after a purge or a formatter pass, versus a stricter judge binary).

## Fix

- [ ] Run the battery on master and record the current numbers.
- [ ] Decide: repair what the judge reports, or hand-annotate the open items.
- [ ] Harvest each report (inline verdicts, `check-rows --strict`, bare rows), then archive it with `git mv` and a Live-remainder banner.
- [ ] Retire the stale claim at `ROADMAP.md:63` on the way: it says `enum`, `const` and other reserved keywords cannot be property keys in `#{}` value literals; backtick keys work (probe 2026-11-28).

## To verify

`docs-gates run` is green on master with the `audit_max: 0` pin, and `docs/status/` holds only current reports.

---

💘 Generated with Crush
