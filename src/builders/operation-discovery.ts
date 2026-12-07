/**
 * Operation Discovery
 *
 * Scans TypeSpec decorator state and bare namespace operations to discover
 * all AsyncAPI operations, their channels, and message types.
 */

import {
  getDiscriminator,
  getDiscriminatedUnionFromInheritance,
  isStdNamespace,
  type Namespace,
  type Operation,
  type Program,
  type Type,
} from "@typespec/compiler";
import {
  inferActionFromName,
  iterNamedTypes,
  namesOfTypes,
  operationAction,
  resolveMessageKey,
  returnModelTypes,
} from "./shared-utils.js";
import {
  getDoc,
  type AsyncAPIConsolidatedState,
  getSummary,
  type BuilderFn,
  nameOfType,
  type DocumentBuildContext,
} from "./_imports.js";
import { schemaNameForType } from "../schema-ref.js";
import type {
  DiscoveredMessage,
  DiscoveredOp,
  MessagePayload,
} from "./types.js";
import type { OperationAction } from "../domain/models/asyncapi-document.js";
import { ensureChannel } from "./channel-builder.js";
import { findEnclosingServiceNamespace } from "./cross-emitter-validation.js";
import {
  type HttpRouteFacts,
  isHttpLibraryLoaded,
} from "./http-route-facts.js";
import {
  type ProgramDiagnostic,
  reportProgramDiagnostic,
} from "../decorator-helpers.js";

/**
 * Discover all operations from three sources:
 * 1a. @publish/@subscribe + @channel decorated operations
 * 1b. @channel-decorated operations without @publish/@subscribe
 * 1c. Bare operations (no decorators at all)
 *
 * Populates context.discoveredOps, context.opToChannel, context.channelDocs,
 * and context.opDocs.
 */
export const discoverOperations: BuilderFn = (state, ctx) => {
  discoverDecoratedOps(state, ctx);
  discoverChannelOnlyOps(state, ctx);
  discoverBareOps(state, ctx);
};

/**
 * The messages an operation carries: one per model its return type names (a
 * discriminated base expands to one per derived model). A payload is the
 * declared schema of that model, or an inline schema for a return type that
 * is not declared (an array, scalar or record); `void` carries no payload.
 * A declared model keeps its name as the message key; any other message is
 * named after its operation, with the type name appended when one operation
 * carries several such messages.
 */
function resolveMessages(
  ctx: DocumentBuildContext,
  state: AsyncAPIConsolidatedState,
  operation: Type,
  fallbackName: string,
): DiscoveredMessage[] {
  const variants = [
    ...new Set(
      returnModelTypes(operation).flatMap<Type>((model) => {
        if (model.kind !== "Model") {
          return [model];
        }
        const discriminator = getDiscriminator(ctx.program, model);
        if (!discriminator) {
          return [model];
        }
        const [union] = getDiscriminatedUnionFromInheritance(
          model,
          discriminator,
        );
        return union.variants.size > 0 ? [...union.variants.values()] : [model];
      }),
    ),
  ];
  if (variants.length === 0) {
    const returnType =
      operation.kind === "Operation" ? operation.returnType : undefined;
    const payload: MessagePayload | undefined =
      returnType && !isVoid(returnType)
        ? { kind: "inline", schema: ctx.inlineSchemaOf(returnType) }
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

function capitalized(name: string): string {
  return name.replace(/^./u, (first) => first.toUpperCase());
}

function isVoid(type: Type): boolean {
  return type.kind === "Intrinsic" && type.name === "void";
}

function discoveredOp(
  action: OperationAction,
  operation: Type,
  opName: string,
  channelKey: string,
  messages: DiscoveredMessage[],
): DiscoveredOp {
  return { action, channelKey, messages, opName, operation };
}

/** 1a. Operations from @publish/@subscribe + @channel decorators. */
function discoverDecoratedOps(
  state: AsyncAPIConsolidatedState,
  ctx: DocumentBuildContext,
): void {
  for (const { type, name, data } of iterNamedTypes(state.channels)) {
    const channelKey = data.id ?? data.path;
    ctx.opToChannel.set(name, channelKey);
    const channel = ensureChannel(ctx, channelKey, data.path);
    if (channel.address !== data.path) {
      reportProgramDiagnostic(ctx.program, {
        code: "conflicting-channel-address",
        target: type,
        format: {
          channelId: channelKey,
          firstAddress: String(channel.address),
          secondAddress: data.path,
        },
      });
    }
    const channelDoc = getDoc(ctx.program, type);
    if (channelDoc) {
      ctx.channelDocs.set(channelKey, channelDoc);
    }
    const channelSummary = getSummary(ctx.program, type);
    if (channelSummary !== undefined) {
      ctx.channelSummaries.set(channelKey, channelSummary);
    }
    const channelTags = state.tags.get(type);
    if (channelTags && channelTags.length > 0) {
      ctx.channelTags.set(channelKey, channelTags);
    }
  }

  for (const { type, name, data } of iterNamedTypes(state.operations)) {
    const opId = state.operationIds.get(type);
    const opName = opId ?? name;
    const channelKey = ctx.opToChannel.get(name) ?? name;

    let messages = resolveMessages(ctx, state, type, opName);
    if (data.messageType) {
      messages = [
        {
          key: data.messageType,
          payload: { kind: "schema", schemaName: data.messageType },
        },
      ];
    }

    const doc = getDoc(ctx.program, type);
    if (doc) {
      ctx.opDocs.set(opName, doc);
    }

    ctx.discoveredOps.push(
      discoveredOp(
        operationAction(data.type),
        type,
        opName,
        channelKey,
        messages,
      ),
    );
  }
}

/** Resolve the operation name from `@operationId` if present, else fall back to the type name. */
function resolveOpName(
  state: AsyncAPIConsolidatedState,
  type: Type,
  fallback: string,
): string {
  return state.operationIds.get(type) ?? fallback;
}

/** 1b. Channels with @channel but no @publish/@subscribe. */
const discoverChannelOnlyOps: BuilderFn = (state, ctx) => {
  const opsWithType = namesOfTypes(state.operations);
  for (const { type, name, data } of iterNamedTypes(state.channels)) {
    if (opsWithType.has(name)) {
      continue;
    }
    const opName = resolveOpName(state, type, name);
    const channelKey = data.id ?? data.path;
    const messages = resolveMessages(ctx, state, type, opName);
    ctx.discoveredOps.push(
      discoveredOp(
        inferActionFromName(name),
        type,
        opName,
        channelKey,
        messages,
      ),
    );
  }
};

/** 1c. Bare operations (no decorators at all). */
const discoverBareOps: BuilderFn = (state, ctx) => {
  const allKnownOps = new Set([
    ...namesOfTypes(state.operations),
    ...namesOfTypes(state.channels),
  ]);
  // In mixed REST + events programs, bare operations under a @service namespace are REST operations.
  // Keep them out of the AsyncAPI document because @typespec/http routes them as REST endpoints.
  // The "decorated ops exist" guard keeps pure minimal specs (no @publish/@subscribe/@channel) unchanged.
  const restOpsAreInPlay =
    isHttpLibraryLoaded(ctx.program) &&
    (state.operations.size > 0 || state.channels.size > 0);
  // Ownership decision uses the resolved HTTP route table when readable.
  // Service containment is the fallback. A routed operation belongs to the
  // REST contract, never to the event document.
  const { httpRouteFacts } = ctx;
  const isHttpOwned = (op: Operation): boolean =>
    httpRouteFacts
      ? httpRouteFacts.isRouted(op)
      : findEnclosingServiceNamespace(ctx.program, op) !== undefined;
  let warnedAboutInference = false;
  const globalNs = ctx.program.getGlobalNamespaceType();
  const namespaces = collectNonStdNamespaces(globalNs);
  for (const ns of namespaces) {
    for (const [opName, op] of ns.operations) {
      if (allKnownOps.has(opName)) {
        continue;
      }
      if (restOpsAreInPlay && isHttpOwned(op)) {
        reportSkippedBareOp(ctx, op, opName, httpRouteFacts);
        if (httpRouteFacts === undefined && !warnedAboutInference) {
          warnedAboutInference = true;
          reportBareOpServiceDiagnostic(
            ctx.program,
            "bare-op-inference-deprecated",
            op,
            opName,
          );
        }
        continue;
      }
      const effectiveName = resolveOpName(state, op, opName);
      const messages = resolveMessages(ctx, state, op, effectiveName);
      const bareDoc = getDoc(ctx.program, op);
      if (bareDoc) {
        ctx.opDocs.set(effectiveName, bareDoc);
      }
      ctx.discoveredOps.push(
        discoveredOp(
          inferActionFromName(opName),
          op,
          effectiveName,
          opName,
          messages,
        ),
      );
    }
  }
};

/** Every namespace in the subtree, with stdlib namespaces pruned. */
function collectNonStdNamespaces(root: Namespace): Namespace[] {
  const result: Namespace[] = [];
  const visit = (ns: Namespace): void => {
    if (ns.name && isStdNamespace(ns)) {
      return;
    }
    result.push(ns);
    for (const child of ns.namespaces.values()) {
      visit(child);
    }
  };
  visit(root);
  return result;
}

/** Signal the ownership decision for a bare operation claimed by http. */
function reportSkippedBareOp(
  ctx: DocumentBuildContext,
  op: Operation,
  opName: string,
  httpRouteFacts: HttpRouteFacts | undefined,
): void {
  const route = httpRouteFacts?.routeOf(op);
  if (route) {
    reportProgramDiagnostic(ctx.program, {
      code: "bare-op-assumed-rest",
      target: op,
      format: {
        operationName: opName,
        path: route.path,
        verb: route.verb.toUpperCase(),
      },
    });
    return;
  }
  reportBareOpServiceDiagnostic(
    ctx.program,
    "bare-op-assumed-rest",
    op,
    opName,
    "assumed",
  );
}

/** Report a bare-op diagnostic with operationName/serviceName interpolation. */
function reportBareOpServiceDiagnostic(
  program: Program,
  code: ProgramDiagnostic["code"],
  op: Operation,
  opName: string,
  messageId?: string,
): void {
  const service = findEnclosingServiceNamespace(program, op);
  reportProgramDiagnostic(program, {
    code,
    target: op,
    format: { operationName: opName, serviceName: service?.name ?? "" },
    messageId,
  });
}
