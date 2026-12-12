import type { ModelProperty, Type } from "@typespec/compiler";
import type {
  AsyncAPIConsolidatedState,
  DocumentBuildContext,
} from "./_imports.js";
import type { DiscoveredMessage } from "./types.js";
import { channelAddressOf } from "./channel-builder.js";
import {
  capitalized,
  isVoid,
  resolveMessagesOf,
  returnTypeOf,
} from "./message-resolution.js";
import { extractChannelParameters } from "./shared-utils.js";

export interface OperationMessages {
  messages: DiscoveredMessage[];
  reply: DiscoveredMessage[];
}

export function operationMessages(
  ctx: DocumentBuildContext,
  state: AsyncAPIConsolidatedState,
  operation: Type,
  opName: string,
  channelKey: string,
): OperationMessages {
  const parameters = messageParameters(
    operation,
    channelAddressOf(ctx, channelKey),
  );
  if (parameters.length === 0) {
    return {
      messages: resolveMessagesOf(ctx, state, returnTypeOf(operation), opName),
      reply: [],
    };
  }
  const returnType = returnTypeOf(operation);
  return {
    messages: parameters.flatMap((parameter) =>
      resolveMessagesOf(
        ctx,
        state,
        parameter.type,
        `${opName}${capitalized(parameter.name)}`,
      ),
    ),
    reply:
      returnType && !isVoid(returnType)
        ? resolveMessagesOf(ctx, state, returnType, opName)
        : [],
  };
}

function messageParameters(
  operation: Type,
  channelAddress: string,
): ModelProperty[] {
  if (operation.kind !== "Operation") {
    return [];
  }
  const channelParameters = extractChannelParameters(channelAddress) ?? {};
  return [...operation.parameters.properties.values()].filter(
    (parameter) => !Object.hasOwn(channelParameters, parameter.name),
  );
}
