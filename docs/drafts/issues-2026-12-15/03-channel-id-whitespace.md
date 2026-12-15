## Symptom

On master `f3f70b2e`, with no diagnostic:

| Decorator                           | Channel key in the document        |
| ----------------------------------- | ---------------------------------- |
| `@channel(" events ", "my id")`     | `my id`                            |
| `@channel("events", "line\nbreak")` | a key that contains a newline      |
| `@channel("   ")`                   | `   ` (an address of three spaces) |

An empty address reports `missing-channel-path`, and an empty id reports `invalid-channel-id`. Nothing else is checked, so a channel can be keyed by whitespace only or by a string with a line break.

## Root cause (source), verified by reading

`$channel` in `src/minimal-decorators.ts` rejects a falsy `path` and an id that is exactly `""`, then stores both as given. `"   "` is truthy, and `"line\nbreak"` is not `""`.

## Fix

- [ ] An address that is blank after trimming reports `missing-channel-path`.
- [ ] An id or an address with a control character reports `invalid-channel-id`.
- [ ] Decide whether an id with spaces stays allowed, and write the rule into the channels guide.
- [ ] Tests for each, with the channel keys of the emitted document.

## To verify

Each of the three specs above reports a diagnostic and emits no channel.

---

💘 Generated with Crush
