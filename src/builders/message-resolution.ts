import {
  getDiscriminator,
  getDiscriminatedUnionFromInheritance,
  type Type,
} from "@typespec/compiler";
import {
  type AsyncAPIConsolidatedState,
  type DocumentBuildContext,
  nameOfType,
} from "./_imports.js";
import { namedModelTypes, resolveMessageKey } from "./shared-utils.js";
import { schemaNameForType } from "../schema-ref.js";
import type {
  DiscoveredMessage,
  MessagePayload,
} from "./types.js";

/**
 * The messages a type carries: one per model it names (a discriminated
 * base expands to one per derived model). A payload is the declared
 * schema of that model, or an inline schema for a type that is not
 * declared (an array, scalar or record); `void` carries no payload.
 * A declared model keeps its name as the message key; any other message is
 * named after `fallbackName`, with the type name appended when one type
 * carries several such messages.
 */
export function resolveMessagesOf(
  ctx: DocumentBuildContext,
  state: AsyncAPIConsolidatedState,
  type: Type | undefined,
  fallbackName: string,
): DiscoveredMessage[] {
  const variants = [
    ...new Set(
      namedModelTypes(type).flatMap<Type>((model) => {
        if (model.kind !== "Model") {
          return [model];
        }
        const discriminator = getDiscriminator(ctx.program, model);
        if (!discriminator) {
          return [model];
        }
        const [union] = getDiscriminatedUnionFromInheritance(
          ctx.program,
          model,
          discriminator,
        );
        return union.variants.size > 0 ? [...union.variants.values()] : [model];
      }),
    ),
  ];
  if (variants.length === 0) {
    const payload: MessagePayload | undefined =
      type && !isVoid(type)
        ? { kind: "inline", schema: ctx.inlineSchemaOf(type) }
        : undefined;
    return [{ key: fallbackName, ...(payload ? { payload } : {}) }];
  }
  const inlineKeyOf = (variant: Type): string =>
    variants.length === 1
      ? fallbackName
      : `${fallbackName}${capitalized(nameOfType(variant) ?? "payload")}`;
  return variants.map((variant) => {
    const schemaName = schemaNameForType(variant);
    const payload: MessagePayload | undefined = schemaName
      ? { kind: "schema", schemaName }
      : isVoid(variant)
        ? undefined
        : { kind: "inline", schema: ctx.inlineSchemaOf(variant) };
    return {
      key: schemaName
        ? resolveMessageKey(variant, state.messages)
        : inlineKeyOf(variant),
      payload,
    };
  });
}

export function returnTypeOf(operation: Type): Type | undefined {
  return operation.kind === "Operation" ? operation.returnType : undefined;
}

export function capitalized(name: string): string {
  return name.replace(/^./u, (first) => first.toUpperCase());
}

export function isVoid(type: Type): boolean {
  return type.kind === "Intrinsic" && type.name === "void";
}
