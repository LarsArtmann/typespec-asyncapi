import { createAssetEmitter } from "@typespec/asset-emitter";
import type { AssetEmitter } from "@typespec/asset-emitter";
import type { EmitContext, Type } from "@typespec/compiler";
import type {
  AsyncAPIEmitterOptions,
  JsonSchema,
} from "./domain/models/asyncapi-document.js";
import { reportProgramDiagnostic } from "./decorator-helpers.js";
import { getOwn, setOwn } from "./domain/name-map.js";
import { AsyncAPISchemaEmitter } from "./schema-emitter.js";
import { extractValue } from "./extract-value.js";
import { markExclusiveUnions } from "./union-exclusivity.js";

/**
 * The inline JSON Schema of a type that is not declared as a named schema,
 * such as an array, tuple, scalar or record used as an operation's return
 * type or parameter. An unconstrained schema when the emitter yields nothing
 * for the type.
 */
export type InlineSchemaOf = (type: Type) => JsonSchema;

/** The named schema declarations of a program and its inline schema resolver. */
export interface SchemaSource {
  readonly declarations: Record<string, JsonSchema>;
  readonly inlineSchemaOf: InlineSchemaOf;
}

export function createSchemaSource(
  context: EmitContext<AsyncAPIEmitterOptions>,
): SchemaSource {
  const declarations: Record<string, JsonSchema> = {};

  const report = (
    code: "duplicate-schema-name" | "schema-generation-failed",
    format: Record<string, string>,
  ): void => {
    reportProgramDiagnostic(context.program, {
      code,
      target: context.program.getGlobalNamespaceType(),
      format,
    });
  };

  try {
    const assetEmitter = createAssetEmitter<JsonSchema, AsyncAPIEmitterOptions>(
      context.program,
      AsyncAPISchemaEmitter,
      context,
    );

    assetEmitter.emitProgram();

    for (const sourceFile of assetEmitter.getSourceFiles()) {
      const scope = sourceFile.globalScope;
      for (const declaration of scope.declarations) {
        if (!declaration.name || !(declaration.value as object | undefined)) {
          continue;
        }
        if (getOwn(declarations, declaration.name) !== undefined) {
          report("duplicate-schema-name", { name: declaration.name });
        }
        setOwn(declarations, declaration.name, declaration.value as JsonSchema);
      }
    }

    const inlineSchemaOf = inlineSchemaOfWith(assetEmitter);
    for (const schema of Object.values(declarations)) {
      markExclusiveUnions(schema, declarations);
    }
    return {
      declarations,
      inlineSchemaOf: (type): JsonSchema => {
        const schema = inlineSchemaOf(type);
        markExclusiveUnions(schema, declarations);
        return schema;
      },
    };
  } catch (error) {
    report("schema-generation-failed", { error: String(error) });
    return { declarations, inlineSchemaOf: () => ({}) };
  }
}

/**
 * Resolve inline schemas through the emitter that declared the named ones.
 * The source file's global scope is the reference context, so a declaration
 * nested in an inline type (a template instantiation) resolves to its `$ref`.
 */
function inlineSchemaOfWith(
  assetEmitter: AssetEmitter<JsonSchema, AsyncAPIEmitterOptions>,
): InlineSchemaOf {
  const scope = assetEmitter.getSourceFiles()[0]?.globalScope;
  return (type) =>
    extractValue(
      assetEmitter.emitTypeReference(type, { referenceContext: { scope } }),
    );
}

export function generateSchemas(
  context: EmitContext<AsyncAPIEmitterOptions>,
): Record<string, JsonSchema> {
  return createSchemaSource(context).declarations;
}
