import type { OpenAPISchema3_1 } from "@typespec/openapi3";
import {
  annotateSchema,
  type AnnotationSite,
  objectKeywords,
} from "./schema-annotation.js";
import { fail } from "./diagnostics.js";
import {
  child,
  entries,
  type ImportDocument,
  isRecord,
  object,
  type RecordValue,
} from "./input.js";

export interface SchemaRegistry {
  readonly doc: ImportDocument;
  add: (input: unknown, at: string, preferred: string) => string;
}

const types = [
  "string",
  "boolean",
  "integer",
  "number",
  "array",
  "object",
  "null",
] as const;
export type ProjectedSchema = OpenAPISchema3_1 | { $ref: string };

export function declaredType(type: unknown): string | undefined {
  const parts = (Array.isArray(type) ? type : [type]).filter(
    (part) => part !== "null",
  );
  return parts.length === 1 && typeof parts[0] === "string"
    ? parts[0]
    : undefined;
}

function isNullable(type: unknown): boolean {
  return Array.isArray(type) && type.includes("null");
}

export function isSupportedType(type: unknown): boolean {
  const declared = declaredType(type);
  return (
    declared !== undefined &&
    declared !== "null" &&
    types.some((candidate) => candidate === declared) &&
    !(isNullable(type) && (declared === "array" || declared === "object"))
  );
}

export function hasObjectKeywords(value: RecordValue): boolean {
  return objectKeywords.some((keyword) => Object.hasOwn(value, keyword));
}

export function isModelSchema(value: RecordValue): boolean {
  const type = declaredType(value.type);
  return (
    type === "object" ||
    type === "array" ||
    (value.type === undefined && hasObjectKeywords(value))
  );
}

export function projectSchema(
  input: unknown,
  at: string,
  registry: SchemaRegistry,
  site?: AnnotationSite,
): ProjectedSchema {
  const { doc } = registry;
  if (input === true) {
    return {};
  }
  if (input === false) {
    fail(at, "Boolean false schemas are not supported.");
  }
  const value = object(input, at);
  if (Object.hasOwn(value, "$ref")) {
    doc.fields(value, at, ["$ref"]);
    return {
      $ref: `#/components/schemas/${registry.add(value, at, "Schema")}`,
    };
  }
  if (Object.hasOwn(value, "schemaFormat") || Object.hasOwn(value, "schema")) {
    fail(at, "Multi Format Schema Objects are not supported.");
  }
  const type = types.find(
    (candidate) => candidate === declaredType(value.type),
  );
  if (value.type !== undefined && !isSupportedType(value.type)) {
    fail(child(at, "type"), "Expected a supported JSON Schema type.");
  }
  const inferred = value.type === undefined && hasObjectKeywords(value);
  if (inferred) {
    doc.warn(
      at,
      "Schema declares no type; imported as an object from its keywords.",
      "normalized-value",
    );
  }
  annotateSchema(
    doc,
    value,
    at,
    site,
    inferred ? "object" : declaredType(value.type),
  );
  if (isNullable(value.type)) {
    return { type: [type ?? fail(at, "Expected a JSON type."), "null"] };
  }
  if (type === "object" || inferred) {
    return projectObject(at, value, registry, site);
  }
  if (type === "array") {
    if (Array.isArray(value.items)) {
      fail(child(at, "items"), "Tuple schemas are not supported.");
    }
    return {
      type,
      ...(value.items === undefined
        ? {}
        : {
            items: projectSchema(value.items, child(at, "items"), registry),
          }),
    };
  }
  return type === undefined ? {} : { type };
}

function projectObject(
  at: string,
  value: RecordValue,
  registry: SchemaRegistry,
  site: AnnotationSite | undefined,
): OpenAPISchema3_1 {
  const propsAt = child(at, "properties");
  const properties = Object.fromEntries(
    entries(value.properties, propsAt).map(([key, schema]) => {
      const path = child(propsAt, key);
      if (key === "__proto__" || key === "") {
        fail(path, "This property name cannot be emitted safely.");
      }
      return [
        key,
        projectSchema(
          schema,
          path,
          registry,
          site?.member === ""
            ? { entry: site.entry, member: child("", key) }
            : undefined,
        ),
      ];
    }),
  );
  const required = value.required ?? [];
  if (
    !Array.isArray(required) ||
    !required.every(
      (key): key is string =>
        typeof key === "string" && Object.hasOwn(properties, key),
    )
  ) {
    fail(
      child(at, "required"),
      "Required fields must name declared properties.",
    );
  }
  const additional = value.additionalProperties;
  const additionalAt = child(at, "additionalProperties");
  if (
    additional !== undefined &&
    typeof additional !== "boolean" &&
    !isRecord(additional)
  ) {
    fail(additionalAt, "Expected a boolean or schema object.");
  }
  return {
    type: "object",
    properties,
    required,
    ...(isRecord(additional)
      ? {
          additionalProperties: projectSchema(
            additional,
            additionalAt,
            registry,
          ),
        }
      : {}),
  };
}
