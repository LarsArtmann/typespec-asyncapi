/**
 * Message Builder
 *
 * Builds message objects from @message decorator state and auto-registered
 * messages. Applies correlation IDs, headers, bindings, tags, and @doc.
 */

import type {
  JsonSchema,
  MessageObject,
} from "../domain/models/asyncapi-document.js";
import type { Model, Program, Type } from "@typespec/compiler";
import {
  getDoc,
  getExamples,
  getOwn,
  nameOfType,
  setOwn,
  serializeValueAsJson,
  withMessage,
} from "./_imports.js";
import type { AsyncAPIConsolidatedState, BuilderFn } from "./_imports.js";
import { operationOfType, type DocumentBuildContext } from "./types.js";
import {
  buildMessageObject,
  iterNamedTypes,
  resolveMessageKey,
} from "./shared-utils.js";

/** Merge explicit @message decorator data into the messages map. */
export const mergeExplicitMessages: BuilderFn = (state, ctx) => {
  for (const { type, name, data } of iterNamedTypes(state.messages)) {
    const msgKey = data.messageId ?? name;
    const msgObj: MessageObject = buildMessageObject(
      msgKey,
      { kind: "schema", schemaName: name },
      {
        title: data.title,
        contentType: data.contentType,
        summary: data.description,
      },
    );

    if (data.payload !== undefined) {
      msgObj.payload = data.payload;
    }
    if (data.schemaFormat !== undefined) {
      msgObj.payload = {
        schemaFormat: data.schemaFormat,
        schema: msgObj.payload ?? {},
      };
    }
    if (data.examples !== undefined && data.examples.length > 0) {
      msgObj.examples = data.examples;
    }

    applyCorrelationId(state, type, msgObj);
    applyHeaders(state, type, msgObj);
    applyMessageBindings(state, type, msgObj);
    applyMessageExamples(ctx.program, type as Model, msgObj);

    setOwn(ctx.messages, msgKey, msgObj);
  }

  applyExplicitMessageDocs(state, ctx);
  applyAutoMessageDecorators(state, ctx);
  applyMessageExtensions(state, ctx);
};

/**
 * Apply operation-level `@correlationId` to every message the operation
 * references (explicit model-level correlationIds win). Resolves message
 * objects through the operation's `$ref` pointers.
 */
export const applyOperationCorrelationIds: BuilderFn = (state, ctx) => {
  for (const [type, correlation] of state.correlationIds) {
    if ((type as { kind?: string }).kind !== "Operation") {
      continue;
    }
    const op = operationOfType(ctx, type);
    if (!op?.messages) {
      continue;
    }
    for (const ref of op.messages) {
      const message = resolveMessageRef(ctx, ref.$ref);
      if (message && message.correlationId === undefined) {
        message.correlationId = { location: correlation.location };
      }
    }
  }
};

/**
 * Resolve `#/channels/{ch}/messages/{key}` through the `$ref` chain to the
 * message object in `ctx.messages`.
 */
function resolveMessageRef(
  ctx: DocumentBuildContext,
  pointer: string,
): MessageObject | undefined {
  const match = /^#\/channels\/(?<channel>[^/]+)\/messages\/(?<key>.+)$/u.exec(
    pointer,
  );
  if (!match?.groups?.channel || !match.groups.key) {
    return undefined;
  }
  const channel = getOwn(
    ctx.channels,
    decodeURIComponent(match.groups.channel),
  );
  const messageRef = channel?.messages
    ? getOwn(channel.messages, decodeURIComponent(match.groups.key))
    : undefined;
  if (!messageRef) {
    return undefined;
  }
  const componentMatch = /^#\/components\/messages\/(?<name>.+)$/u.exec(
    messageRef.$ref,
  );
  const name = componentMatch?.groups?.name;
  return name ? getOwn(ctx.messages, decodeURIComponent(name)) : undefined;
}

/** Merge `@extension("x-...", value)` state from Model targets into their message objects. */
export const applyMessageExtensions: BuilderFn = (state, ctx) => {
  for (const [type, extensions] of state.objectExtensions) {
    if ((type as { kind?: string }).kind !== "Model") {
      continue;
    }
    const messageKey = resolveMessageKey(type, state.messages);
    withMessage(ctx, messageKey, (msg) => {
      Object.assign(msg, extensions);
    });
  }
};

/** Apply @doc to messages without explicit @message description. */
const applyExplicitMessageDocs: BuilderFn = (state, ctx) => {
  for (const { type, name, data } of iterNamedTypes(state.messages)) {
    const key = data.messageId ?? name;
    withMessage(ctx, key, (msg) => {
      if (!msg.summary) {
        const doc = getDoc(ctx.program, type);
        if (doc) {
          msg.summary = doc;
        }
      }
    });
  }
};

/** Apply decorators (correlation, headers, bindings, tags) to auto-registered messages. */
const applyAutoMessageDecorators: BuilderFn = (state, ctx) => {
  for (const type of new Set([
    ...state.correlationIds.keys(),
    ...state.messageHeaders.keys(),
    ...state.protocolBindings.keys(),
    ...state.tags.keys(),
  ])) {
    const typeName = nameOfType(type);
    if (!typeName) {
      continue;
    }
    const msgData = state.messages.get(type);
    const key = msgData?.messageId ?? typeName;
    withMessage(ctx, key, (msg) => {
      applyCorrelationId(state, type, msg, true);
      applyHeaders(state, type, msg, true);
      applyMessageBindings(state, type, msg, true);

      const msgTags = state.tags.get(type);
      if (msgTags && msgTags.length > 0 && !msg.tags) {
        msg.tags = msgTags;
      }
    });
  }
};

/**
 * Read a value from state for a given message property, optionally skipping
 * when the message already has that property set.
 *
 * Returns `null` when the value should not be applied (skipped or absent).
 */
function readDecoratorValue<T>(
  state: AsyncAPIConsolidatedState,
  type: Type,
  msg: MessageObject,
  opts: {
    prop: keyof MessageObject;
    skipExisting: boolean;
    read: (s: AsyncAPIConsolidatedState, t: Type) => T | null;
  },
): T | null {
  if (opts.skipExisting && msg[opts.prop] !== undefined) {
    return null;
  }
  return opts.read(state, type);
}

/**
 * Common signature for functions that apply a single decorator to a message.
 * Used by `applyCorrelationId`, `applyHeaders`, and `applyMessageBindings`.
 */
type MessageDecoratorFn = (
  state: AsyncAPIConsolidatedState,
  type: Type,
  msg: MessageObject,
  skipExisting?: boolean,
) => void;

/**
 * Apply a value read from state to a single message property, skipping when
 * the message already has the property set. The common body shared by
 * `applyCorrelationId`, `applyHeaders`, and `applyMessageBindings`.
 */
function applyMessageDecorator<K extends keyof MessageObject>(opts: {
  state: AsyncAPIConsolidatedState;
  type: Type;
  msg: MessageObject;
  prop: K;
  skipExisting: boolean;
  read: (s: AsyncAPIConsolidatedState, t: Type) => MessageObject[K] | null;
}): void {
  const value = readDecoratorValue(opts.state, opts.type, opts.msg, {
    prop: opts.prop,
    skipExisting: opts.skipExisting,
    read: opts.read,
  });
  if (value !== null) {
    opts.msg[opts.prop] = value;
  }
}

/** Build a `MessageDecoratorFn` from a property name and a read callback. */
function messageDecorator<K extends keyof MessageObject>(
  prop: K,
  read: (s: AsyncAPIConsolidatedState, t: Type) => MessageObject[K] | null,
): MessageDecoratorFn {
  return (state, type, msg, skipExisting = false) => {
    applyMessageDecorator({ state, type, msg, prop, skipExisting, read });
  };
}

/** Apply correlation ID to a message if present in state. */
const applyCorrelationId = messageDecorator("correlationId", (s, t) => {
  const correlation = s.correlationIds.get(t);
  return correlation ? { location: correlation.location } : null;
});

/** Apply headers to a message if present in state. */
const applyHeaders = messageDecorator("headers", (s, t) => {
  const headers = s.messageHeaders.get(t);
  if (!headers || headers.length === 0) {
    return null;
  }
  const headerProps: Record<string, JsonSchema> = {};
  for (const h of headers) {
    headerProps[h.name] = {
      type: h.type ?? "string",
      ...(h.description ? { description: h.description } : {}),
    };
  }
  return { properties: headerProps, type: "object" as const };
});

/** Apply protocol bindings to a message if present in state. */
const applyMessageBindings = messageDecorator("bindings", (s, t) => {
  const msgBindings = s.protocolBindings.get(t);
  if (msgBindings && Object.keys(msgBindings).length > 0) {
    return msgBindings;
  }
  return null;
});

/**
 * Populate `MessageObject.examples` from `@example` on the message model.
 * Each example value is serialized to JSON and wrapped as `{ payload: value }`.
 */
function applyMessageExamples(
  program: Program,
  type: Model,
  msg: MessageObject,
): void {
  const examples = getExamples(program, type);
  if (examples.length === 0) {
    return;
  }
  msg.examples = examples.map((ex) => ({
    payload: serializeValueAsJson(program, ex.value, ex.value.type),
  }));
}
