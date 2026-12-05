## Symptom

`typespec-asyncapi-import` uses the channel address as the channel identity (1.4.0, `aa5191c4`):

- A channel whose key differs from its address is emitted as `@channel(<address>)` with the warning "Channel key becomes its address."
- Two channels that share an address stop the import with "Distinct channels with the same address are not supported."

`@channel(address, id)` has supported separate identities since #291 (shipped in 1.2.0), so the emitter no longer forces either restriction.

## Root cause (source)

`src/importer/graph.ts:209` emits `@channel(${literal(channel.address)})`; the two messages are raised at `:133` and `:141`.

## Fix

- [ ] Emit `@channel(address, key)` whenever the key differs from the address.
- [ ] Accept distinct keys at one address; keep rejecting two channels whose keys would collide.
- [ ] Update the "Limits of the result" and "Rejected input" tables in `website/src/content/docs/reference/import-cli.md` and the drift tests.

## To verify

The `account-events` fixture imports with `@channel("accounts/registered", "registrations")` and no normalization warning, and a document with two channels at one address imports.

---

💘 Generated with Crush
