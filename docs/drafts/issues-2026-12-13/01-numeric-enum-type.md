## Symptom

On master `3ee4c987`, with no diagnostic:

| TypeSpec                            | Emitted schema                         |
| ----------------------------------- | -------------------------------------- |
| `enum Level { low: 1, high: 2 }`    | `{ type: "string", enum: [1, 2] }`     |
| `enum Mixed { one: 1, two: "two" }` | `{ type: "string", enum: [1, "two"] }` |

No JSON value satisfies the first schema: a value is a string or it is `1`, never both. A number enum therefore documents a channel on which no message can be valid, and the document still passes the AsyncAPI 3.1.0 schema and every gate of this repository.

## Root cause (source)

`src/schema-fragments.ts:19` (`enumSchema`) and `src/schema-emitter.ts:331` (the enum branch of a union) write `type: "string"` next to every list of enum values. That holds for a string enum only.

## Fix

- [ ] Derive `type` from the member values: all strings gives `string`, integers give `integer`, other numbers give `number`, a mix gives no `type`.
- [ ] Tests in `test/compliance/type-mapping-completeness.test.ts` for a string enum, a numeric enum, an enum of floats and a mixed enum.

## To verify

The two enums above emit `{ type: "integer", enum: [1, 2] }` and `{ enum: [1, "two"] }`, and a string enum is unchanged.

---

💘 Generated with Crush
