---
title: Emitter options
description: Generated from source on every run of scripts/generate-references.ts — never hand-edit.
---

> **Generated file** — produced by `scripts/generate-references.ts` (`pnpm run references:generate`). Never hand-edit; the drift test fails if this file is stale.

## Emitter options

| Option            | Type                                                                                                      | Description                                                                                                                       |
| ----------------- | --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `"asyncapi-id"`   | string?                                                                                                   | Unique document identifier (AsyncAPI root `id`, e.g. a URN)                                                                       |
| `contact`         | ContactObject?                                                                                            | Contact information for the exposed API.                                                                                          |
| `description`     | string?                                                                                                   | A short description of the API. The service namespace `@doc` is used when this option is not set.                                 |
| `externalDocs`    | ExternalDocumentationObject?                                                                              | External documentation.                                                                                                           |
| `"file-type"`     | \| "json" \| "yaml" \| "yml" \| { format: "json" \| "yaml" \| "yml"; pretty?: boolean; indent?: number }? | Output file format (json, yaml, yml) or detailed format config                                                                    |
| `license`         | LicenseObject?                                                                                            | License information for the exposed API.                                                                                          |
| `"output-dir"`    | string?                                                                                                   | Output directory for generated files                                                                                              |
| `"output-file"`   | string?                                                                                                   | Output file name without extension                                                                                                |
| `"split-schemas"` | boolean?                                                                                                  | Split schemas into individual files under a schemas/ subdirectory                                                                 |
| `termsOfService`  | string?                                                                                                   | URL to the Terms of Service.                                                                                                      |
| `title`           | string?                                                                                                   | Generated document title                                                                                                          |
| `version`         | string?                                                                                                   | Version written to info.version (default "1.0.0"). Quote it in tspconfig.yaml, because an unquoted 1.10 is read as the number 1.1 |
