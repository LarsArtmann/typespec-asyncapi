import { child, type ImportDocument, type RecordValue } from "./input.js";
import type { SchemaAnnotations } from "./schema-source.js";
import { literal, tspValue } from "./source.js";

export interface AnnotationSite {
  entry: SchemaAnnotations;
  member: string;
}

export const objectKeywords = [
  "properties",
  "required",
  "additionalProperties",
] as const;
const structural = ["type", ...objectKeywords, "items"] as const;
const keywords = new Set([
  "const",
  "enum",
  "format",
  "default",
  "examples",
  "deprecated",
  "readOnly",
  "writeOnly",
  "minimum",
  "maximum",
  "exclusiveMinimum",
  "exclusiveMaximum",
  "multipleOf",
  "minLength",
  "maxLength",
  "pattern",
  "minItems",
  "maxItems",
  "uniqueItems",
  "minProperties",
  "maxProperties",
]);

export function annotateSchema(
  doc: ImportDocument,
  value: RecordValue,
  at: string,
  site: AnnotationSite | undefined,
  declared: string | undefined,
): void {
  const decorators: string[] = [];
  for (const [key, item] of Object.entries(value)) {
    const pointer = child(at, key);
    if (objectKeywords.some((keyword) => keyword === key)) {
      if (declared !== undefined && declared !== "object") {
        doc.warn(
          pointer,
          "Object keyword on a non-object schema is not imported.",
        );
      }
      if (
        key !== "additionalProperties" ||
        item !== false ||
        declared !== "object"
      ) {
        continue;
      }
    } else if (structural.some((field) => field === key)) {
      if (key === "items" && declared !== "array") {
        doc.warn(pointer, "Items without an array type are not imported.");
      }
      continue;
    }
    if (!site) {
      doc.warn(pointer, "Keyword on a nested schema is not imported.");
    } else if (key === "description" && typeof item === "string") {
      decorators.push(`@doc(${literal(item)})`);
    } else if (key === "title" && typeof item === "string") {
      decorators.push(`@summary(${literal(item)})`);
    } else if (
      keywords.has(key) ||
      key === "additionalProperties" ||
      /^x-[\w.-]+$/u.test(key)
    ) {
      decorators.push(
        `@jsonSchemaExtension(${literal(key)}, ${tspValue(item, pointer)})`,
      );
    } else {
      doc.warn(pointer, "Schema keyword is not imported.");
    }
  }
  if (site && decorators.length > 0) {
    site.entry.annotations.set(site.member, decorators);
  }
}
