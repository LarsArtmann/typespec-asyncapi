/**
 * Constraint Mapper — bridges TypeSpec stdlib decorators to JSON Schema keywords.
 *
 * TypeSpec provides 16 constraint/metadata mappings (`@minValue`, `@pattern`,
 * `@doc`, `#deprecated`, `= defaults`, etc.) that users apply to model
 * properties and declarations. The compiler exposes getter functions for each.
 * This module reads those getters and merges the values onto a `JsonSchema`
 * object, producing the correct JSON Schema keywords.
 *
 * Validation keywords (minimum, pattern, etc.) are only applied to inline
 * schemas. When the schema is a `$ref`, validation siblings are semantically
 * ignored by JSON Schema Draft-07, so they are skipped. Metadata
 * (`deprecated`, `description`, `title`, `examples`, `default`) is always
 * applied as `$ref` siblings.
 */

import type {
  DecoratorApplication,
  Enum,
  Model,
  ModelProperty,
  Program,
  Scalar,
  Type,
  Union,
  Value,
} from "@typespec/compiler";
import {
  getDoc,
  getEncode,
  getExamples,
  getFormat,
  getLifecycleVisibilityEnum,
  getMaxLength,
  getMaxItems,
  getMaxValue,
  getMaxValueExclusive,
  getMinLength,
  getMinItems,
  getMinValue,
  getMinValueExclusive,
  getPattern,
  getSummary,
  getVisibilityForClass,
  isDeprecated,
  serializeValueAsJson,
} from "@typespec/compiler";
import type { JsonSchema } from "./domain/models/asyncapi-document.js";
import { reportProgramDiagnostic } from "./decorator-helpers.js";
import { jsonSchemaExtensionMap } from "./state-writers.js";

/** Types that accept `@example` per TypeSpec stdlib. */
type ExampleTarget = Model | Scalar | Enum | Union | ModelProperty;

/**
 * Read a target's merged `@jsonSchemaExtension` record (repeatable; the
 * outermost same-key application wins). Returns `undefined` when none exist.
 */
function getJsonSchemaExtensions(
  program: Program,
  target: ExampleTarget,
): Record<string, unknown> | undefined {
  return jsonSchemaExtensionMap(program).get(target);
}

/**
 * Validation-constraint mapping table: each entry pairs a TypeSpec getter
 * with the JSON Schema keyword it maps to. Iterated in `applyConstraints`
 * via a single loop, replacing 10 structurally identical if-blocks.
 */
interface ConstraintEntry {
  getter: (p: Program, t: ModelProperty) => number | string | undefined;
  keyword: string;
}

const CONSTRAINT_TABLE: readonly ConstraintEntry[] = [
  { getter: getMinValue, keyword: "minimum" },
  { getter: getMaxValue, keyword: "maximum" },
  { getter: getMinValueExclusive, keyword: "exclusiveMinimum" },
  { getter: getMaxValueExclusive, keyword: "exclusiveMaximum" },
  { getter: getMinLength, keyword: "minLength" },
  { getter: getMaxLength, keyword: "maxLength" },
  { getter: getPattern, keyword: "pattern" },
  { getter: getFormat, keyword: "format" },
  { getter: getMinItems, keyword: "minItems" },
  { getter: getMaxItems, keyword: "maxItems" },
];

/**
 * Safely resolve `@encode` data for any target type. `getEncode` only accepts
 * `ModelProperty | Scalar`, so non-encodable types (Model, Enum, Union) return
 * `undefined`.
 */
function resolveEncode(
  program: Program,
  target: Type,
): ReturnType<typeof getEncode> {
  return target.kind === "ModelProperty" || target.kind === "Scalar"
    ? getEncode(program, target)
    : undefined;
}

/**
 * A default or an example of `target` as the wire carries it. The compiler
 * serializes a number that `@encode` writes as a string to a string. A
 * boolean it leaves as it is, although the schema then says `string`, so
 * that is done here.
 */
function wireValue(
  program: Program,
  value: Value,
  type: Type,
  target: Type,
): unknown {
  const encode = resolveEncode(program, target);
  const serialized = serializeValueAsJson(program, value, type, encode);
  const asString =
    encode !== undefined &&
    encode.encoding === undefined &&
    program.checker.isStdType(encode.type, "string");
  if (!asString || typeof serialized !== "boolean") {
    return serialized;
  }
  return serialized ? "true" : "false";
}

/**
 * Lifecycle values that change the emitted schema: `Read` sets `readOnly`,
 * `Create` and `Update` set `writeOnly`. Every other visibility value is reported.
 */
const MAPPED_LIFECYCLE_VALUES: ReadonlySet<string> = new Set([
  "Read",
  "Create",
  "Update",
]);

/**
 * Stdlib decorators that set visibility on a property. None of them has a
 * complete JSON Schema mapping.
 */
const VISIBILITY_DECORATORS: ReadonlySet<string> = new Set([
  "@visibility",
  "@removeVisibility",
  "@invisible",
]);

/** Visibility decorator applications already reported, per program. */
const reportedVisibilityApplications = new WeakMap<Program, WeakSet<object>>();

/**
 * Remember a visibility decorator application. Returns whether it is new to the
 * program, so a property that is emitted more than once is reported once.
 */
function markReported(
  program: Program,
  application: DecoratorApplication,
): boolean {
  let reported = reportedVisibilityApplications.get(program);
  if (reported === undefined) {
    reported = new WeakSet();
    reportedVisibilityApplications.set(program, reported);
  }
  const identity = application.node ?? application;
  if (reported.has(identity)) {
    return false;
  }
  reported.add(identity);
  return true;
}

/** One visibility decorator argument that the emitted schema cannot carry. */
interface UnmappedVisibility {
  messageId: "default" | "invisible";
  format: { decorator: string; value: string; property: string };
}

/**
 * List the arguments of one visibility decorator application that the emitted
 * schema cannot carry: the visibility class of `@invisible`, and every
 * `@visibility` or `@removeVisibility` member that sets no JSON Schema keyword.
 */
function unmappedVisibilityOf(
  application: DecoratorApplication,
  decorator: string,
  lifecycle: Enum,
  prop: ModelProperty,
): UnmappedVisibility[] {
  if (decorator === "@invisible") {
    const visibilityClass = application.args[0]?.value;
    return visibilityClass?.entityKind === "Type" &&
      visibilityClass.kind === "Enum"
      ? [
          {
            messageId: "invisible",
            format: {
              decorator,
              value: visibilityClass.name,
              property: prop.name,
            },
          },
        ]
      : [];
  }
  const unmapped: UnmappedVisibility[] = [];
  for (const { value } of application.args) {
    if (value.entityKind !== "Value" || value.valueKind !== "EnumValue") {
      continue;
    }
    const member = value.value;
    if (member.enum === lifecycle && MAPPED_LIFECYCLE_VALUES.has(member.name)) {
      continue;
    }
    unmapped.push({
      messageId: "default",
      format: {
        decorator,
        value: `${member.enum.name}.${member.name}`,
        property: prop.name,
      },
    });
  }
  return unmapped;
}

/**
 * Report the stdlib visibility decorators of a property that the emitted schema
 * cannot carry: `@visibility` and `@removeVisibility` values without a JSON
 * Schema keyword, and `@invisible`, which hides the property from every context
 * of its class. Visibility that other libraries set programmatically is not
 * reported, because the modeler did not write it.
 */
function reportUnmappedVisibility(program: Program, prop: ModelProperty): void {
  const stdlib = program.getGlobalNamespaceType().namespaces.get("TypeSpec");
  const lifecycle = getLifecycleVisibilityEnum(program);
  for (const application of prop.decorators) {
    const { definition } = application;
    const decorator =
      definition !== undefined && definition.namespace === stdlib
        ? definition.name
        : undefined;
    if (
      decorator === undefined ||
      !VISIBILITY_DECORATORS.has(decorator) ||
      !markReported(program, application)
    ) {
      continue;
    }
    const reports = unmappedVisibilityOf(
      application,
      decorator,
      lifecycle,
      prop,
    );
    for (const { messageId, format } of reports) {
      reportProgramDiagnostic(program, {
        code: "unmapped-visibility",
        target: application.node ?? prop,
        messageId,
        format,
      });
    }
  }
}

/**
 * Apply all metadata decorators/directives (doc, deprecated, summary, examples)
 * to a schema in one call. Used for model, enum, and scalar declarations.
 */
export function applyMetadata(
  program: Program,
  target: ExampleTarget,
  schema: JsonSchema,
): void {
  const doc = getDoc(program, target);
  if (doc) {
    schema.description = doc;
  }

  if (isDeprecated(program, target)) {
    schema.deprecated = true;
  }

  const summary = getSummary(program, target);
  if (summary !== undefined) {
    schema.title = summary;
  }

  const examples = getExamples(program, target);
  if (examples.length > 0) {
    schema.examples = examples.map((ex) =>
      wireValue(program, ex.value, ex.value.type, target),
    );
  }

  const extensions = getJsonSchemaExtensions(program, target);
  if (extensions) {
    Object.assign(schema, extensions);
  }
}

/**
 * Apply all constraints and metadata to a model property's schema.
 *
 * Metadata (doc, deprecated, summary, examples, default, visibility) is
 * applied first — these survive as `$ref` siblings. Validation keywords
 * (minimum, pattern, etc.) are skipped when the schema is a `$ref`.
 *
 * @returns the same `schema` object (for chaining).
 */
export function applyConstraints(
  program: Program,
  prop: ModelProperty,
  schema: JsonSchema,
): JsonSchema {
  applyMetadata(program, prop, schema);

  if (prop.defaultValue) {
    schema.default = wireValue(
      program,
      prop.defaultValue,
      prop.defaultValue.type,
      prop,
    );
  }

  // @visibility → readOnly/writeOnly (annotation keywords, survive as $ref siblings)
  const lifecycle = getLifecycleVisibilityEnum(program);
  const modifiers = getVisibilityForClass(program, prop, lifecycle);
  if (modifiers.size > 0) {
    const names = new Set([...modifiers.values()].map((m) => m.name));
    const hasRead = names.has("Read");
    const hasWrite = names.has("Create") || names.has("Update");
    if (hasRead && !hasWrite) {
      schema.readOnly = true;
    } else if (hasWrite && !hasRead) {
      schema.writeOnly = true;
    }
  }
  reportUnmappedVisibility(program, prop);

  if (schema.$ref) {
    return schema;
  }

  for (const { getter, keyword } of CONSTRAINT_TABLE) {
    const val = getter(program, prop);
    if (val !== undefined) {
      schema[keyword] = val;
    }
  }

  return schema;
}
