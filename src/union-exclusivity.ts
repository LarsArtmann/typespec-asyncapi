import {
  refSchema,
  type JsonSchema,
} from "./domain/models/asyncapi-document.js";

type Literal = string | number | boolean | null;

/** A property that a schema requires, with the literal values the property may take. */
interface LiteralTag {
  readonly property: string;
  readonly values: ReadonlySet<Literal>;
}

/**
 * Rewrite `anyOf` into `oneOf` where the two accept the same values.
 *
 * A TypeSpec union is inclusive: a value belongs to it when it matches at
 * least one variant, so a union is composed as `anyOf`. A `oneOf` is narrower,
 * it rejects a value that matches two variants. The two agree only for a
 * tagged union: every variant requires a property whose values are literals,
 * and no value of that property is allowed by two variants, so no value
 * matches two variants. Two models whose shapes overlap (`{ a }` and
 * `{ a, b }`) share no such property and stay `anyOf`.
 *
 * The decision reads the emitted schemas, so an encoded property name and a
 * literal union are judged as they are written. Only the keywords the emitter
 * composes are visited; a default, an example or an extension keeps its data.
 */
export function markExclusiveUnions(
  schema: JsonSchema,
  declarations: Record<string, JsonSchema>,
): void {
  const declared = new Map<string, JsonSchema>(
    Object.entries(declarations).map(([name, declaration]) => [
      refSchema(name).$ref,
      declaration,
    ]),
  );
  visit(schema, (node) => {
    const { anyOf } = node;
    if (anyOf !== undefined && isTagged(anyOf, declared)) {
      renameKeyword(node, "anyOf", "oneOf");
    }
  });
}

function visit(schema: JsonSchema, found: (schema: JsonSchema) => void): void {
  found(schema);
  const members: JsonSchema[] = [
    ...Object.values(schema.properties ?? {}),
    ...(schema.anyOf ?? []),
    ...(schema.allOf ?? []),
    ...(schema.oneOf ?? []),
  ];
  const { items, additionalProperties, not } = schema;
  if (Array.isArray(items)) {
    members.push(...items);
  } else if (items !== undefined) {
    members.push(items);
  }
  if (typeof additionalProperties === "object") {
    members.push(additionalProperties);
  }
  if (not !== undefined) {
    members.push(not);
  }
  for (const member of members) {
    visit(member, found);
  }
}

/** Whether every variant requires a property whose literal values no other variant allows. */
function isTagged(
  variants: JsonSchema[],
  declarations: Map<string, JsonSchema>,
): boolean {
  const [first, ...rest] = variants.map((variant) =>
    literalTagsOf(variant, declarations),
  );
  if (first === undefined || first.length === 0) {
    return false;
  }
  return rest.every((others) => first.some((tag) => isExclusive(tag, others)));
}

function isExclusive(tag: LiteralTag, others: LiteralTag[]): boolean {
  const other = others.find((candidate) => candidate.property === tag.property);
  return (
    other !== undefined &&
    [...tag.values].every((value) => !other.values.has(value))
  );
}

/** The required properties of a variant that are limited to literal values. */
function literalTagsOf(
  variant: JsonSchema,
  declarations: Map<string, JsonSchema>,
): LiteralTag[] {
  const schema =
    variant.$ref === undefined ? variant : declarations.get(variant.$ref);
  const tags: LiteralTag[] = [];
  for (const property of schema?.required ?? []) {
    const values = literalsOf(schema?.properties?.[property]);
    if (values !== undefined) {
      tags.push({ property, values });
    }
  }
  return tags;
}

function literalsOf(
  schema: JsonSchema | undefined,
): ReadonlySet<Literal> | undefined {
  if (schema === undefined) {
    return undefined;
  }
  if (isLiteral(schema.const)) {
    return new Set([schema.const]);
  }
  const { enum: members } = schema;
  if (!Array.isArray(members)) {
    return undefined;
  }
  const literals = members.filter((member): member is Literal =>
    isLiteral(member),
  );
  return literals.length === members.length ? new Set(literals) : undefined;
}

function isLiteral(value: unknown): value is Literal {
  return (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean" ||
    value === null
  );
}

/** Rename a keyword in place and keep the position it had among the others. */
function renameKeyword(schema: JsonSchema, from: "anyOf", to: "oneOf"): void {
  const entries = Object.entries(schema).map(
    ([key, value]) => [key === from ? to : key, value] as const,
  );
  for (const key of Object.keys(schema)) {
    Reflect.deleteProperty(schema, key);
  }
  for (const [key, value] of entries) {
    schema[key] = value;
  }
}
