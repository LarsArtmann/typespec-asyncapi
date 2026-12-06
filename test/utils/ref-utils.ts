/**
 * Test utilities for JSON Pointer `$ref` values.
 *
 * Resolves `$ref` values against a document per RFC 6901 (including
 * `~1` → `/` and `~0` → `~` unescaping) so ref-chain tests do not
 * silently pass on escaped tokens.
 *
 * `$ref` collection is not implemented here: `collectRefs` is
 * re-exported from `ref-integrity.ts`, the single implementation.
 */

/**
 * Resolve a JSON Pointer `$ref` against a document. Returns the target or null.
 * Returns null for a pointer that is malformed or does not resolve.
 */
export function resolveRef(doc: unknown, ref: string): unknown | null {
  if (!ref.startsWith("#/")) {
    return null;
  }
  let pointer: string;
  try {
    pointer = decodeURIComponent(ref.slice(2));
  } catch {
    return null;
  }
  const parts = pointer.split("/");
  let current: unknown = doc;
  for (const part of parts) {
    if (current == null || typeof current !== "object") {
      return null;
    }
    const decoded = part.replaceAll("~1", "/").replaceAll("~0", "~");
    const record = current as Record<string, unknown>;
    current = Object.hasOwn(record, decoded) ? record[decoded] : undefined;
  }
  return current === undefined ? null : current;
}

export { collectRefs } from "./ref-integrity.js";
