/**
 * Operation Builder
 *
 * Builds AsyncAPI operation objects from discovered operations,
 * applying tags, bindings, and @doc descriptions.
 */

import {
  escapeRefToken,
  refChannel,
  type OperationObject,
  type OperationReply,
  type Ref,
  type SecurityRequirement,
} from "../domain/models/asyncapi-document.js";
import { reportProgramDiagnostic } from "../decorator-helpers.js";
import { getDoc, getOwn, getSummary, nameOfType, setOwn } from "./_imports.js";
import type {
  AsyncAPIConsolidatedState,
  BuilderFn,
  DocumentBuildContext,
} from "./_imports.js";
import type { DiscoveredMessage, DiscoveredOp } from "./types.js";
import {
  buildOperationMessageRef,
  ensureChannelWithAddress,
  registerMessage,
} from "./channel-builder.js";

/** Build all operations from discovered ops, applying decorators and replies. */
export const buildOperations: BuilderFn = (state, ctx) => {
  for (const op of ctx.discoveredOps) {
    const messages = uniqueMessages(op.messages);
    registerMessages(ctx, op.channelKey, messages);

    const operationObj: OperationObject = {
      action: op.action,
      channel: refChannel(op.channelKey),
      messages: messageRefs(op.channelKey, messages),
    };

    const opType = op.operation;
    const doc = getDoc(ctx.program, opType);
    if (doc) {
      ctx.opDocs.set(op.opName, doc);
    }

    const summary = getSummary(ctx.program, opType);
    if (summary !== undefined) {
      operationObj.summary = summary;
    }

    const tags = state.tags.get(opType);
    if (tags && tags.length > 0) {
      operationObj.tags = tags;
    }

    const bindings = state.protocolBindings.get(opType);
    if (bindings && Object.keys(bindings).length > 0) {
      operationObj.bindings = bindings;
    }

    const opExtensions = state.objectExtensions.get(opType);
    if (opExtensions) {
      Object.assign(operationObj, opExtensions);
    }

    applyOperationSecurity(state, ctx, op, operationObj);
    const reply = buildOperationReply(state, ctx, op);
    if (reply) {
      operationObj.reply = reply;
    }

    setOwn(ctx.operations, op.opName, operationObj);
  }

  applyOperationDocs(ctx);
};

function registerMessages(
  ctx: DocumentBuildContext,
  channelKey: string,
  messages: DiscoveredMessage[],
): void {
  for (const message of messages) {
    registerMessage(ctx, message.key, channelKey, undefined, message.payload);
  }
}

function messageRefs(channelKey: string, messages: DiscoveredMessage[]): Ref[] {
  return messages.map((message) =>
    buildOperationMessageRef(channelKey, message.key),
  );
}

function uniqueMessages(messages: DiscoveredMessage[]): DiscoveredMessage[] {
  const seen = new Set<string>();
  return messages.filter((message) => {
    if (seen.has(message.key)) {
      return false;
    }
    seen.add(message.key);
    return true;
  });
}

/** The names of every scheme that a `@security` decorator defines. */
function definedSecuritySchemeNames(
  state: AsyncAPIConsolidatedState,
): Set<string> {
  const names = new Set<string>();
  for (const configs of state.securityConfigs.values()) {
    for (const config of configs) {
      names.add(config.name);
    }
  }
  return names;
}

/**
 * Attach `@operationSecurity` requirements for the schemes that `@security`
 * defines; a name nobody defined is reported, never referenced.
 */
function applyOperationSecurity(
  state: AsyncAPIConsolidatedState,
  ctx: DocumentBuildContext,
  op: DiscoveredOp,
  operationObj: OperationObject,
): void {
  const refs = state.operationSecurityRefs.get(op.operation);
  if (!refs || refs.length === 0) {
    return;
  }
  const defined = definedSecuritySchemeNames(state);
  const requirements: SecurityRequirement[] = [];
  for (const { name } of refs) {
    if (defined.has(name)) {
      requirements.push({
        $ref: `#/components/securitySchemes/${escapeRefToken(name)}`,
      });
    } else {
      reportProgramDiagnostic(ctx.program, {
        code: "unknown-security-scheme",
        target: op.operation,
        format: { operationName: op.opName, schemeName: name },
      });
    }
  }
  if (requirements.length > 0) {
    operationObj.security = requirements;
  }
}

/** Apply @doc descriptions to operations from the opDocs map. */
function applyOperationDocs(ctx: DocumentBuildContext): void {
  for (const [opName, doc] of ctx.opDocs) {
    const op = getOwn(ctx.operations, opName);
    if (op && !op.description) {
      op.description = doc;
    }
  }
}

function buildOperationReply(
  state: AsyncAPIConsolidatedState,
  ctx: DocumentBuildContext,
  op: DiscoveredOp,
): OperationReply | undefined {
  const replyData = state.operationReplies.get(op.operation);
  const messages = uniqueMessages([
    ...(replyData ? [declaredReplyMessage(state, replyData.messageName)] : []),
    ...op.reply,
  ]);
  if (messages.length === 0) {
    return undefined;
  }
  const target = replyData?.address;
  const channelKey =
    target?.kind === "channel"
      ? ensureChannelWithAddress(ctx, target.address)
      : op.channelKey;
  registerMessages(ctx, channelKey, messages);
  const reply: OperationReply = {
    messages: messageRefs(channelKey, messages),
  };
  if (target?.kind === "runtime") {
    reply.address = {
      location: target.location,
    };
  }
  if (target?.kind === "channel") {
    reply.channel = refChannel(channelKey);
  }
  return reply;
}

/** The message an `@reply` names, keyed by its `@messageId` when it has one. */
function declaredReplyMessage(
  state: AsyncAPIConsolidatedState,
  modelName: string,
): DiscoveredMessage {
  const messageId = [...state.messages].find(
    ([modelType, msgData]) =>
      nameOfType(modelType) === modelName && msgData.messageId,
  )?.[1].messageId;
  return {
    key: messageId ?? modelName,
    payload: { kind: "schema", schemaName: modelName },
  };
}
