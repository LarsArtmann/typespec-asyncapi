## Symptom

Known gaps after #295 and the 1.4.0 release:

- `website/src/content/docs/faq.mdx` does not say that importing schemas needs the optional peer `@typespec/openapi3`.
- The FAQ answer "How is this different from tsp-asyncapi?" does not mention the import CLI, although the README and the landing page list it.
- `docs/DOMAIN_LANGUAGE.md` lacks the importer terms (`ImportWarning`, JSON Pointer, warning versus rejected input).
- `docs/adr/0003-asyncapi-importer-architecture.md` still has the status "Proposed" and phrases the shipped CLI as a proposal; re-read it for accuracy after `6e5222cd` changed the warnings.
- `website/src/content/docs/guides/schemas.md` does not say that `@encode` on a nullable property applies to the non-null variant.
- `FEATURES.md` "Schema Generation" lacks the indexed-model rule (a model with an indexer keeps it).
- The comparison tables in the README and the landing page carry a hand-written "checked" date, and the competitor's "Not offered" claim for importing was verified from the npm README only.

## Fix

- [ ] One change per bullet above, each with the fact stated on the page.

## To verify

Each page states the fact, and the docs-gates vocabulary check passes with the importer terms.

---

💘 Generated with Crush
