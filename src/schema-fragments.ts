/**
 * Pure JSON Schema fragment constructors.
 *
 * Small, side-effect-free builders shared by the schema emitter's
 * declaration paths (literals, enums, union composition).
 */
import type {
  EnumMember,
  Model,
  ModelIndexer,
  Program,
  Type,
} from "@typespec/compiler";
import { isNumericType } from "@typespec/compiler";
import type { JsonSchema } from "./domain/models/asyncapi-document.js";

/** Build a `{ const: value }` literal schema. */
export function constSchema(value: unknown): JsonSchema {
  return { const: value };
}

/** Build the enum schema of a map of `EnumMember`. */
export function enumSchema(members: Map<string, EnumMember>): JsonSchema {
  return enumSchemaOf(
    [...members.values()].map((member) => member.value ?? member.name),
  );
}

export type EnumType = "string" | "integer" | "number";

export function enumTypeOf(
  values: readonly (string | number)[],
): EnumType | undefined {
  if (values.every((value) => typeof value === "string")) {
    return "string";
  }
  const numbers = values.filter(
    (value): value is number => typeof value === "number",
  );
  if (numbers.length < values.length) {
    return undefined;
  }
  return numbers.every((value) => Number.isInteger(value))
    ? "integer"
    : "number";
}

export function enumSchemaOf(values: (string | number)[]): JsonSchema {
  const distinct = [...new Set(values)];
  const type = enumTypeOf(distinct);
  return type === undefined ? { enum: distinct } : { enum: distinct, type };
}

function isNumericIndexer(program: Program, indexer: ModelIndexer): boolean {
  return isNumericType(program, indexer.key);
}

export function indexedSchema(
  model: Model,
  program: Program,
  item: JsonSchema,
): JsonSchema {
  const { indexer } = model;
  return indexer && isNumericIndexer(program, indexer)
    ? { items: item, type: "array" }
    : { additionalProperties: item, type: "object" };
}

export function arrayElementOf(
  model: Model,
  program: Program,
): Type | undefined {
  const { indexer, baseModel } = model;
  if (indexer && isNumericIndexer(program, indexer)) {
    return indexer.value;
  }
  return baseModel === undefined
    ? undefined
    : arrayElementOf(baseModel, program);
}

/**
 * Compose union variants into `anyOf`. A TypeSpec union is inclusive: a value
 * belongs to it when it matches at least one variant, and a `oneOf` would
 * reject a value that matches two. `markExclusiveUnions` turns a tagged union
 * into `oneOf` once the variants' schemas exist. A union with an
 * unconstrained variant is unconstrained, equal variants are written once,
 * and one variant stands alone.
 */
export function composeUnionVariants(variants: JsonSchema[]): JsonSchema {
  const distinct = distinctSchemas(variants);
  if (distinct.some((variant) => Object.keys(variant).length === 0)) {
    return {};
  }
  const only = onlyVariant(distinct);
  return only ? { ...only } : { anyOf: distinct };
}

function distinctSchemas(variants: JsonSchema[]): JsonSchema[] {
  const seen = new Set<string>();
  return variants.filter((variant) => {
    const key = JSON.stringify(variant);
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

function onlyVariant(variants: JsonSchema[]): JsonSchema | undefined {
  const [first, ...rest] = variants;
  return rest.length === 0 ? first : undefined;
}
