/**
 * $ref integrity helpers for tests.
 *
 * Utilities to collect every `$ref` string in a document and to find
 * local JSON Pointer references that do not resolve within that document.
 */

/**
 * Collects every string stored under a key named `$ref` in the value,
 * depth-first in encounter order, without following the references.
 *
 * Cyclic objects are handled by stopping traversal at already-visited
 * objects. Non-string `$ref` values are skipped.
 *
 * @param value - Arbitrary document value to walk
 * @returns The collected `$ref` strings in encounter order
 */
export function collectRefs(value: unknown): string[] {
  const refs: string[] = [];
  const visited = new Set<object>();
  walk(value, visited, refs);
  return refs;
}

function walk(
  value: unknown,
  visited: Set<object>,
  refs: string[],
): void {
  if (typeof value === "string") {
    return;
  }
  if (value === null || typeof value !== "object") {
    return;
  }
  if (visited.has(value)) {
    return;
  }
  visited.add(value);
  if (Array.isArray(value)) {
    for (const item of value) {
      walk(item, visited, refs);
    }
    return;
  }
  const record: Record<string, unknown> =
    value as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    const child = record[key];
    if (key === "$ref" && typeof child === "string") {
      refs.push(child);
    } else {
      walk(child, visited, refs);
    }
  }
}

/**
 * Returns the local (`#`-prefixed) references in the document that do not
 * resolve, in encounter order and without duplicates.
 *
 * A token is decoded with `decodeURIComponent` and then JSON Pointer
 * unescaped (`~1` before `~0`). Each step requires an own property, so
 * inherited keys count as missing. Walks through non-objects, tokens that
 * fail to decode, and pointers resolving to `undefined` all count as
 * dangling; `#` itself never dangles.
 *
 * @param doc - The document the references point into
 * @returns The dangling references in encounter order, deduplicated
 */
export function danglingRefs(doc: unknown): string[] {
  const dangling: string[] = [];
  const seen = new Set<string>();
  for (const ref of collectRefs(doc)) {
    if (!ref.startsWith("#") || seen.has(ref)) {
      continue;
    }
    seen.add(ref);
    if (!resolvesLocally(doc, ref.slice(1))) {
      dangling.push(ref);
    }
  }
  return dangling;
}

function resolvesLocally(doc: unknown, pointer: string): boolean {
  if (pointer === "") {
    return true;
  }
  let owner: unknown = doc;
  const tokens = pointer.startsWith("/")
    ? pointer.slice(1).split("/")
    : pointer.split("/");
  for (const rawToken of tokens) {
    const token = decodeToken(rawToken);
    if (token === undefined) {
      return false;
    }
    if (owner === null || typeof owner !== "object") {
      return false;
    }
    if (!Object.hasOwn(owner, token)) {
      return false;
    }
    owner = (owner as Record<string, unknown>)[token];
  }
  return owner !== undefined;
}

function decodeToken(token: string): string | undefined {
  let decoded: string;
  try {
    decoded = decodeURIComponent(token);
  } catch {
    return undefined;
  }
  return decoded.replaceAll("~1", "/").replaceAll("~0", "~");
}
