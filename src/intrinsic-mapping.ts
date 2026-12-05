/**
 * Scalar type name to JSON Schema type mapping.
 */

import {
  getEncode,
  isNullType,
  type ModelProperty,
  type Program,
  type Scalar,
  type Type,
} from "@typespec/compiler";
import { isStdlibType } from "./stdlib-helpers.js";
import type { JsonSchema } from "./domain/models/asyncapi-document.js";

/**
 * JSON Schema for a scalar. Standard-library scalars map by name; a custom
 * scalar takes its wire type from `@encode` when one applies, so
 * `@encode(string) scalar Id extends int64` is a string.
 */
export function scalarToSchema(scalar: Scalar, program: Program): JsonSchema {
  const encoded = isStdlibType(scalar) ? undefined : getEncode(program, scalar);
  let base = encoded?.type ?? scalar;
  while (base.baseScalar && !isStdlibType(base)) {
    base = base.baseScalar;
  }
  return intrinsicToSchema(base.name);
}

/**
 * Inline schema for a scalar property whose own `@encode` changes the wire
 * type (`@encode(string) count: int32`, also `count: Count | null`), which
 * the referenced declaration cannot express.
 */
export function encodedPropertySchema(
  prop: ModelProperty,
  program: Program,
): JsonSchema | undefined {
  const encoded = getEncode(program, prop)?.type;
  const scalar = encoded && scalarOf(prop.type);
  if (!encoded || !scalar || encoded === scalar) {
    return undefined;
  }
  const schema = scalarToSchema(encoded, program);
  return hasNullVariant(prop.type)
    ? { anyOf: [schema, intrinsicToSchema("null")] }
    : schema;
}

/** The one non-null scalar of a scalar or `Scalar | null` type; `undefined` for any other shape. */
function scalarOf(type: Type): Scalar | undefined {
  const variants =
    type.kind === "Union"
      ? [...type.variants.values()].map((variant) => variant.type)
      : [type];
  const scalars = variants.filter(
    (variant): variant is Scalar => variant.kind === "Scalar",
  );
  return scalars.length === 1 &&
    variants.every(
      (variant) => variant.kind === "Scalar" || isNullType(variant),
    )
    ? scalars[0]
    : undefined;
}

function hasNullVariant(type: Type): boolean {
  return (
    type.kind === "Union" &&
    [...type.variants.values()].some((variant) => isNullType(variant.type))
  );
}

export function intrinsicToSchema(typeName: string): JsonSchema {
  switch (typeName) {
    case "string": {
      return { type: "string" };
    }
    case "int8":
    case "int16":
    case "int32":
    case "integer": {
      return {
        format: typeName === "integer" ? undefined : typeName,
        type: "integer",
      };
    }
    case "int64": {
      return { format: "int64", type: "integer" };
    }
    case "uint8": {
      return { format: "uint8", type: "integer" };
    }
    case "uint16": {
      return { format: "uint16", type: "integer" };
    }
    case "uint32": {
      return { format: "uint32", type: "integer" };
    }
    case "uint64": {
      return { format: "uint64", type: "integer" };
    }
    case "safeint": {
      return { format: "safeint", type: "integer" };
    }
    case "float":
    case "float32": {
      return { format: "float", type: "number" };
    }
    case "float64": {
      return { format: "double", type: "number" };
    }
    case "numeric": {
      return { type: "number" };
    }
    case "decimal":
    case "decimal128": {
      return { format: "decimal", type: "string" };
    }
    case "boolean": {
      return { type: "boolean" };
    }
    case "utcDateTime":
    case "offsetDateTime": {
      return { format: "date-time", type: "string" };
    }
    case "unixTimestamp32": {
      return { format: "unix-timestamp", type: "integer" };
    }
    case "plainDate": {
      return { format: "date", type: "string" };
    }
    case "plainTime": {
      return { format: "time", type: "string" };
    }
    case "duration": {
      return { format: "duration", type: "string" };
    }
    case "bytes": {
      return { format: "byte", type: "string" };
    }
    case "url": {
      return { format: "uri", type: "string" };
    }
    case "unknown":
    case "void":
    case "never": {
      return {};
    }
    case "null": {
      return { type: "null" };
    }
    default: {
      return { type: "string" };
    }
  }
}
