## Symptom

A server without `description` is emitted with text nobody wrote. On 1.4.0 (`aa5191c4`), `@server("broker", #{ url: "broker.example.test", protocol: "mqtt" })` on the namespace `Synth` emits `servers.broker.description: "Server for Synth"`. AsyncAPI marks the field optional, so the contract gains a sentence that only restates the namespace.

Messages follow the same pattern in source: a `@message` config without `description` becomes `summary: "Message <name>"` (`src/state-writers.ts:100`, `src/decorator-helpers.ts:335`).

## Root cause (source)

`src/state-writers.ts:121`: `(config.description as string | undefined) ?? \`Server for ${target.name}\``. The fallback is applied when the decorator state is written, so the builder cannot tell a missing description from a real one.

## Fix

- [ ] Leave `description` and `summary` unset when none was given.
- [ ] Update the golden fixtures and compliance tests that assert the synthesized text.

## To verify

The program above emits `servers.broker` without `description`; a `@message(#{ title: "Event" })` without `description` emits no summary.

---

💘 Generated with Crush
