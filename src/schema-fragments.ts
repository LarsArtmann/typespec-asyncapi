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
  Union,
} from "@typespec/compiler";
import { getDiscriminator, isNumericType } from "@typespec/compiler";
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
  const type = enumTypeOf(values);
  return type === undefined ? { enum: values } : { enum: values, type };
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

/** Decide oneOf vs anyOf for union variants, applying discriminator when all variants are models. */
export function composeUnionVariants(
  variants: JsonSchema[],
  union: Union,
  program: Program,
): JsonSchema {
  const allModelVariants = [...union.variants.values()].every(
    (v) => (v.type as { kind: string }).kind === "Model",
  );
  if (allModelVariants) {
    const disc = getDiscriminator(program, union);
    if (disc) {
      return { oneOf: variants, discriminator: disc.propertyName };
    }
    return { oneOf: variants };
  }
  return { anyOf: variants };
}
