/**
 * Operation Builder
 *
 * Builds AsyncAPI operation objects from discovered operations,
 * applying tags, bindings, and @doc descriptions.
 */

import {
  escapeRefToken,
  ref,
  refChannel,
  type OperationObject,
  type OperationReply,
} from "../domain/models/asyncapi-document.js";
import type { Type } from "@typespec/compiler";
import { getDoc, getOwn, getSummary, nameOfType, setOwn } from "./_imports.js";
import type {
  AsyncAPIConsolidatedState,
  BuilderFn,
  DocumentBuildContext,
} from "./_imports.js";
import {
  buildOperationMessageRef,
  registerMessage,
} from "./channel-builder.js";

/** Build a name → Type lookup for operations and channels. */
function buildTypeNameLookup(
  state: AsyncAPIConsolidatedState,
): Map<string, Type> {
  const lookup = new Map<string, Type>();
  for (const type of state.operations.keys()) {
    const name = nameOfType(type);
    if (name) {
      lookup.set(name, type);
    }
  }
  for (const type of state.channels.keys()) {
    const name = nameOfType(type);
    if (name && !lookup.has(name)) {
      lookup.set(name, type);
    }
  }
  return lookup;
}

/** Build all operations from discovered ops, applying decorators and replies. */
export const buildOperations: BuilderFn = (state, ctx) => {
  const opTypeLookup = buildTypeNameLookup(state);

  for (const op of ctx.discoveredOps) {
    for (let i = 0; i < op.messageNames.length; i++) {
      const messageName = op.messageNames[i];
      if (!messageName) {
        continue;
      }
      const schemaName = op.messageSchemaNames[i] ?? messageName;
      registerMessage(ctx, messageName, op.channelKey, undefined, schemaName);
    }

    const operationObj: OperationObject = {
      action: op.action,
      channel: refChannel(op.channelKey),
      messages: op.messageNames.map((name) =>
        buildOperationMessageRef(op.channelKey, name),
      ),
    };

    const opType = opTypeLookup.get(op.opName);
    if (opType) {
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

      const opSecRefs = state.operationSecurityRefs.get(opType);
      if (opSecRefs && opSecRefs.length > 0) {
        operationObj.security = opSecRefs.map((r) => ({
          $ref: `#/components/securitySchemes/${r.name}`,
        }));
      }

      const replyData = state.operationReplies.get(opType);
      if (replyData) {
        const { replyKey, schemaName } = resolveReplyKey(
          state,
          replyData.messageName,
        );
        registerMessage(ctx, replyKey, op.channelKey, undefined, schemaName);
        const reply: OperationReply = {
          messages: [
            ref(
              `#/channels/${escapeRefToken(op.channelKey)}/messages/${escapeRefToken(replyKey)}`,
            ),
          ],
        };
        if (replyData.address) {
          reply.address = {
            location: replyData.address,
          };
        }
        operationObj.reply = reply;
      }
    }

    setOwn(ctx.operations, op.opName, operationObj);
  }

  applyOperationDocs(ctx);
};

/** Apply @doc descriptions to operations from the opDocs map. */
function applyOperationDocs(ctx: DocumentBuildContext): void {
  for (const [opName, doc] of ctx.opDocs) {
    const op = getOwn(ctx.operations, opName);
    if (op && !op.description) {
      op.description = doc;
    }
  }
}

/** Resolve the effective reply message key, checking @messageId overrides. */
function resolveReplyKey(
  state: AsyncAPIConsolidatedState,
  modelName: string,
): { replyKey: string; schemaName: string } {
  for (const [modelType, msgData] of state.messages) {
    if (nameOfType(modelType) === modelName && msgData.messageId) {
      return { replyKey: msgData.messageId, schemaName: modelName };
    }
  }
  return { replyKey: modelName, schemaName: modelName };
}
