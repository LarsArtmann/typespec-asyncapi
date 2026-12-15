/**
 * AsyncAPI JSON Schema Emitter
 *
 * Minimal TypeEmitter that produces JSON Schema objects from TypeSpec models.
 * These are embedded into components.schemas of the AsyncAPI document.
 */

import type {
  BooleanLiteral,
  Enum,
  EnumMember,
  Interface,
  Model,
  ModelProperty,
  NumericLiteral,
  Operation,
  Program,
  Scalar,
  StringLiteral,
  Tuple,
  Type,
  Union,
} from "@typespec/compiler";
import { getDiscriminator, isTemplateInstance } from "@typespec/compiler";
import { TypeEmitter } from "@typespec/asset-emitter";
import type {
  Context,
  EmittedSourceFile,
  EmitterOutput,
  SourceFile,
} from "@typespec/asset-emitter";
import { applyConstraints, applyMetadata } from "./constraint-mapper.js";
import type { AsyncAPIEmitterOptions } from "./infrastructure/configuration/asyncAPIEmitterOptions.js";
import type { JsonSchema } from "./domain/models/asyncapi-document.js";
import {
  encodedPropertySchema,
  intrinsicToSchema,
  scalarToSchema,
} from "./intrinsic-mapping.js";
import { extractValue } from "./extract-value.js";
import { collectModelProperties, wireNameOf } from "./model-properties.js";
import { refForNamedType } from "./schema-ref.js";
import { isStdlibType } from "./stdlib-helpers.js";
import {
  arrayElementOf,
  composeUnionVariants,
  constSchema,
  enumSchema,
  enumSchemaOf,
  indexedSchema,
} from "./schema-fragments.js";

export class AsyncAPISchemaEmitter extends TypeEmitter<
  JsonSchema,
  AsyncAPIEmitterOptions
> {
  private readonly program = this.emitter.getProgram();
  modelDeclaration(model: Model, name: string): EmitterOutput<JsonSchema> {
    return this.declareModelSchema(model, name);
  }
  /** Speakable instantiations declare (`Page<User>` → `PageUser`); stdlib `Record<T>` and unspeakable ones inline. */
  modelInstantiation(
    model: Model,
    name: string | undefined,
  ): EmitterOutput<JsonSchema> {
    if (model.indexer && isStdlibType(model)) {
      return this.indexedModelSchema(model);
    }
    if (name === undefined) {
      return this.inlineModelSchema(model);
    }
    return this.declareModelSchema(model, name);
  }
  private arraySchemaOf(model: Model): JsonSchema | null {
    const element = arrayElementOf(model, this.program);
    return element === undefined ? null : this.arraySchema(element);
  }
  private declareModelSchema(
    model: Model,
    name: string,
  ): EmitterOutput<JsonSchema> {
    const array = this.arraySchemaOf(model);
    if (array) {
      return this.declareSchema(name, model, array);
    }
    const schema = this.objectSchemaOf(model);
    const program = this.emitter.getProgram();
    const disc = getDiscriminator(program, model);
    if (disc) {
      const discProp = model.properties.get(disc.propertyName);
      const wireName = discProp
        ? wireNameOf(this.program, discProp)
        : disc.propertyName;
      schema.discriminator = wireName;
      if (!(schema.required ??= []).includes(wireName)) {
        schema.required.push(wireName);
      }
    }
    return this.declareSchema(name, model, schema);
  }
  /** Add a model's indexer value as `additionalProperties`. */
  private withIndexer(model: Model, schema: JsonSchema): JsonSchema {
    if (model.indexer) {
      schema.additionalProperties = this.elementTypeToSchema(
        model.indexer.value,
      );
    }
    return schema;
  }

  /** The schema of a model with no declaration of its own: its array shape, else its object schema. */
  private inlineModelSchema(model: Model): JsonSchema {
    return this.arraySchemaOf(model) ?? this.objectSchemaOf(model);
  }

  /** A model's own properties and indexer, beside its base when the base keeps a schema of its own. */
  private objectSchemaOf(model: Model): JsonSchema {
    const base = model.baseModel ? this.baseSchemaOf(model.baseModel) : null;
    const schema = this.withIndexer(
      model,
      this.collectPropertiesSchema(model, base === null),
    );
    if (base) {
      schema.allOf = [base];
    }
    return schema;
  }

  modelLiteral(model: Model): EmitterOutput<JsonSchema> {
    return this.collectPropertiesSchema(model, false);
  }
  /** Build `{ properties, type: "object" }` (plus required if any) from a model's properties. */
  private collectPropertiesSchema(
    model: Model,
    includeRequired: boolean,
  ): JsonSchema {
    const { properties, required } = collectModelProperties(
      this.program,
      model,
      includeRequired,
      (prop) => this.propertyToSchema(prop),
    );
    const schema: JsonSchema = { properties, type: "object" };
    if (required.length > 0) {
      schema.required = required;
    }
    return schema;
  }

  unionDeclaration(union: Union, name: string): EmitterOutput<JsonSchema> {
    return this.declareSchema(name, union, this.composedUnionSchema(union));
  }
  /** Template unions: speakable instantiations declare, unspeakable inline. */
  unionInstantiation(
    union: Union,
    name: string | undefined,
  ): EmitterOutput<JsonSchema> {
    const schema = this.composedUnionSchema(union);
    if (name === undefined) {
      return schema;
    }
    return this.declareSchema(name, union, schema);
  }

  intrinsic(intrinsic: Type, _name: string): EmitterOutput<JsonSchema> {
    return intrinsicToSchema((intrinsic as { name?: string }).name ?? "string");
  }

  scalarDeclaration(scalar: Scalar, name: string): EmitterOutput<JsonSchema> {
    return this.declareSchema(
      name,
      scalar,
      scalarToSchema(scalar, this.program),
    );
  }
  scalarInstantiation = (
    s: Scalar,
    name: string | undefined,
  ): EmitterOutput<JsonSchema> =>
    name ? this.scalarDeclaration(s, name) : scalarToSchema(s, this.program);
  stringLiteral = (literal: StringLiteral): EmitterOutput<JsonSchema> =>
    constSchema(literal.value);
  numericLiteral = (literal: NumericLiteral): EmitterOutput<JsonSchema> =>
    constSchema(literal.value);
  booleanLiteral = (literal: BooleanLiteral): EmitterOutput<JsonSchema> =>
    constSchema(literal.value);
  arrayDeclaration = (
    array: Model,
    name: string,
    elementType: Type,
  ): EmitterOutput<JsonSchema> =>
    this.declareSchema(name, array, this.arraySchema(elementType));
  arrayLiteral = (_array: Type, elementType: Type): EmitterOutput<JsonSchema> =>
    this.arraySchema(elementType);
  private arraySchema(elementType: Type): JsonSchema {
    return { items: this.elementTypeToSchema(elementType), type: "array" };
  }

  tupleLiteral = (tuple: Tuple): EmitterOutput<JsonSchema> =>
    this.typeToSchema(tuple);

  unionLiteral = (union: Union): EmitterOutput<JsonSchema> =>
    this.typeToSchema(union);

  /** An indexed model as an array or a record, by the kind of key its indexer has. */
  private indexedModelSchema(model: Model): JsonSchema {
    const value = model.indexer?.value;
    const item = value ? this.elementTypeToSchema(value) : { type: "string" };
    return indexedSchema(model, this.program, item);
  }

  private elementTypeToSchema(elementType: Type): JsonSchema {
    return this.refOrFallback(elementType, (t) => this.typeToSchema(t));
  }

  programContext(_program: Program): Context {
    const sourceFile = this.emitter.createSourceFile("schemas.json");
    return { scope: sourceFile.globalScope };
  }

  operationReturnType = (
    _operation: Operation,
    returnType: Type,
  ): EmitterOutput<JsonSchema> => this.emitter.emitTypeReference(returnType);
  interfaceDeclaration = (_iface: Interface): EmitterOutput<JsonSchema> =>
    this.emitter.result.none();
  enumDeclaration(en: Enum, name: string): EmitterOutput<JsonSchema> {
    return this.declareSchema(name, en, enumSchema(en.members));
  }

  sourceFile(sourceFile: SourceFile<JsonSchema>): EmittedSourceFile {
    return { contents: "", path: sourceFile.path };
  }

  /** Apply metadata decorators to a schema and register it as a named declaration. */
  private declareSchema(
    name: string,
    type: Model | Scalar | Enum | Union,
    schema: JsonSchema,
  ): EmitterOutput<JsonSchema> {
    if (isStdlibType(type)) {
      return schema;
    }
    applyMetadata(this.emitter.getProgram(), type, schema);
    return this.emitter.result.declaration(name, schema);
  }

  /** Compose a union's variants into an enum/oneOf/anyOf schema. */
  private composedUnionSchema(union: Union): JsonSchema {
    return composeUnionVariants(
      this.mapUnionVariants(union),
      union,
      this.emitter.getProgram(),
    );
  }

  /** Map union variants to schemas: named types → `$ref`, literals and enum members → `const`, else the type's own schema. */
  private mapUnionVariants(union: Union): JsonSchema[] {
    return [...union.variants.values()].map((v) =>
      this.refOrFallback(v.type, (t) => this.typeToSchema(t)),
    );
  }

  /**
   * Resolve a type to a JSON Schema. Plain named types short-circuit to a
   * hand-built `$ref` (the namespace walk declares them). Instantiations
   * (`Page<User>`) run `emitTypeReference` first so their declaration is
   * created; empty results fall through to the ref, then `typeToSchema`.
   */
  private refOrFallback(
    elementType: Type,
    fallback: (t: Type) => JsonSchema,
  ): JsonSchema {
    if (elementType.kind === "UnionVariant") {
      return this.refOrFallback(elementType.type, fallback);
    }
    const ref = refForNamedType(elementType);
    if (ref && !isTemplateInstance(elementType)) {
      return ref;
    }
    const extracted = extractValue(this.emitter.emitTypeReference(elementType));
    if (Object.keys(extracted).length > 0) {
      return extracted;
    }
    return ref ?? fallback(elementType);
  }

  /** `$ref` for a named type, emitting template instantiations first so the declaration exists. */
  private refEnsuringDeclaration(t: Type): JsonSchema | null {
    const ref = refForNamedType(t);
    if (ref && isTemplateInstance(t)) {
      this.emitter.emitTypeReference(t);
    }
    return ref;
  }

  /**
   * Composition schema for a base model: `$ref` when named; the base's
   * whole schema when an unspeakable instantiation (`extends Base<{ ... }>`,
   * no declarable name); `null` to flatten the base into the derived model.
   */
  private baseSchemaOf(base: Model): JsonSchema | null {
    return (
      this.refEnsuringDeclaration(base) ??
      (isTemplateInstance(base) ? this.inlineModelSchema(base) : null)
    );
  }

  private propertyToSchema(prop: ModelProperty): JsonSchema {
    const schema =
      encodedPropertySchema(prop, this.program) ??
      this.refOrFallback(prop.type, (t) => this.typeToSchema(t));
    // Interned values shared across usages of a type must be cloned so constraints cannot leak.
    return applyConstraints(this.emitter.getProgram(), prop, { ...schema });
  }

  private typeToSchema(t: Type): JsonSchema {
    const { kind } = t as { kind: string };
    if (kind === "ModelProperty") {
      return this.typeToSchema((t as { type: Type }).type);
    }
    if (kind === "Union") {
      const tUnion = t as Union;
      const variants = [...tUnion.variants.values()].map(
        (v): string | JsonSchema => {
          const inner = v.type;
          const innerKind = (inner as { kind: string }).kind;
          if (
            innerKind === "String" &&
            (inner as { value?: string }).value !== undefined
          ) {
            return (inner as { value: string }).value;
          }
          const variant = this.refOrFallback(inner, (type) =>
            this.typeToSchema(type),
          );
          return { ...variant };
        },
      );
      if (variants.every((v): v is string => typeof v === "string")) {
        return enumSchemaOf(variants);
      }
      const schemaVariants = variants.map((v) =>
        typeof v === "string" ? { const: v } : v,
      );
      return composeUnionVariants(
        schemaVariants,
        tUnion,
        this.emitter.getProgram(),
      );
    }
    if (kind === "Model" && (t as Model).indexer) {
      return this.indexedModelSchema(t as Model);
    }
    if (t.kind === "Scalar" || t.kind === "Intrinsic") {
      return t.kind === "Scalar"
        ? scalarToSchema(t, this.program)
        : intrinsicToSchema(t.name);
    }
    if (kind === "String") {
      return constSchema((t as { value: string }).value);
    }
    if (kind === "Number") {
      return constSchema((t as { value: number }).value);
    }
    if (kind === "Boolean") {
      return constSchema((t as { value: boolean }).value);
    }
    if (kind === "Tuple") {
      return {
        items: (t as Tuple).values.map((v: Type) =>
          this.refOrFallback(v, (inner) => this.typeToSchema(inner)),
        ),
        type: "array",
      };
    }
    if (kind === "Model") {
      return { properties: {}, type: "object" };
    }
    if (kind === "EnumMember") {
      const member = t as EnumMember;
      return constSchema(member.value ?? member.name);
    }
    if (kind === "StringTemplate") {
      return { type: "string" };
    }
    return {};
  }
}
