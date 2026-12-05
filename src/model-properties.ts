/**
 * Property walk for model schemas.
 *
 * Collects a model's properties under their wire-format names, optionally
 * including its base-model chain, into the JSON Schema `properties` map and
 * `required` array.
 */
import type { Model, ModelProperty, Program } from "@typespec/compiler";
import { resolveEncodedName } from "@typespec/compiler";
import type { JsonSchema } from "./domain/models/asyncapi-document.js";
import { getOwn, setOwn } from "./domain/name-map.js";

/** The `properties` map and `required` names of one model. */
export interface ModelProperties {
  properties: Record<string, JsonSchema>;
  required: string[];
}

/** Wire-format property name: `@encodedName("application/json", ...)` when set. */
export function wireNameOf(program: Program, prop: ModelProperty): string {
  return resolveEncodedName(program, prop, "application/json");
}

/** Collect a model's properties, optionally walking its base models first. */
export function collectModelProperties(
  program: Program,
  model: Model,
  includeBase: boolean,
  propertySchema: (prop: ModelProperty) => JsonSchema,
): ModelProperties {
  const properties: Record<string, JsonSchema> = {};
  const required: string[] = [];

  const visit = (current: Model): void => {
    if (includeBase && current.baseModel) {
      visit(current.baseModel);
    }
    for (const [, prop] of current.properties) {
      const wireName = wireNameOf(program, prop);
      if (getOwn(properties, wireName) === undefined) {
        setOwn(properties, wireName, propertySchema(prop));
        if (!prop.optional) {
          required.push(wireName);
        }
      }
    }
  };
  visit(model);

  return { properties, required };
}
