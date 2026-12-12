/**
 * Shared types for the document builder pipeline.
 */

import type { Program, Type } from "@typespec/compiler";
import { getOwn } from "../domain/name-map.js";
import type {
  ChannelObject,
  ExternalDocumentationObject,
  CorrelationIdObject,
  MessageObject,
  OperationAction,
  OperationObject,
  OperationTraitObject,
  MessageTraitObject,
  JsonSchema,
  ParameterObject,
  ProtocolBindings,
  SecurityScheme,
  ServerObject,
  Tag,
} from "../domain/models/asyncapi-document.js";
import type { AsyncAPIConsolidatedState } from "../state.js";
import type { HttpRouteFacts } from "./http-route-facts.js";
import type { InlineSchemaOf } from "../schema-generator.js";

/** A discovered operation from decorator state or bare namespace scanning. */
export interface DiscoveredOp {
  action: OperationAction;
  channelKey: string;
  messages: DiscoveredMessage[];
  opName: string;
  operation: Type;
  reply: DiscoveredMessage[];
}

/** A message's payload: a declared schema by name, or an inline JSON Schema. */
export type MessagePayload =
  | { readonly kind: "schema"; readonly schemaName: string }
  | { readonly kind: "inline"; readonly schema: JsonSchema };

/** A message an operation sends or receives. */
export interface DiscoveredMessage {
  /** Key of the message in `components.messages` and on its channel. */
  key: string;
  /** The payload; absent when the type that names the message is `void`. */
  payload?: MessagePayload;
}

/** Mutable accumulator maps shared across all builder functions. */
export interface DocumentBuildContext {
  channels: Record<string, ChannelObject>;
  operations: Record<string, OperationObject>;
  messages: Record<string, MessageObject>;
  servers: Record<string, ServerObject>;
  securitySchemes: Record<string, SecurityScheme>;
  schemas: Record<string, JsonSchema>;
  tags: Record<string, Tag>;
  operationTraits: Record<string, OperationTraitObject>;
  messageTraits: Record<string, MessageTraitObject>;
  reusableParameters: Record<string, ParameterObject>;
  reusableCorrelationIds: Record<string, CorrelationIdObject>;
  reusableServers: Record<string, ServerObject>;
  operationBindings: Record<string, ProtocolBindings>;
  messageBindings: Record<string, ProtocolBindings>;
  serverBindings: Record<string, ProtocolBindings>;
  channelBindings: Record<string, ProtocolBindings>;
  discoveredOps: DiscoveredOp[];
  opToChannel: Map<string, string>;
  channelDocs: Map<string, string>;
  channelSummaries: Map<string, string>;
  channelTags: Map<string, Tag[]>;
  infoExternalDocs?: ExternalDocumentationObject;
  opDocs: Map<string, string>;
  program: Program;
  /** Resolved `@typespec/http` route table, when the program provides one. */
  httpRouteFacts?: HttpRouteFacts;
  /**
   * Inline JSON Schema of a type that is not declared as a named schema,
   * such as an operation's return type or a parameter.
   */
  inlineSchemaOf: InlineSchemaOf;
}

/** Standard signature shared by every document builder function. */
export type BuilderFn = (
  state: AsyncAPIConsolidatedState,
  ctx: DocumentBuildContext,
) => void;

/** Extract the name from a TypeSpec Type, if it has one. */
export function nameOfType(type: Type): string | undefined {
  if ("name" in type && typeof type.name === "string") {
    return type.name;
  }
  return undefined;
}

/** Apply `fn` to the message at `key` if it exists in the context. */
export function withMessage(
  ctx: DocumentBuildContext,
  key: string,
  fn: (msg: MessageObject) => void,
): void {
  const msg = getOwn(ctx.messages, key);
  if (msg) {
    fn(msg);
  }
}

/** The emitted operation object for a TypeSpec operation type. */
export function operationOfType(
  ctx: DocumentBuildContext,
  type: Type,
): OperationObject | undefined {
  const discovered = ctx.discoveredOps.find((op) => op.operation === type);
  return discovered ? getOwn(ctx.operations, discovered.opName) : undefined;
}
