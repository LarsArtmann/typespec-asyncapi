/**
 * TypeSpec AsyncAPI Decorators
 *
 * Decorator implementations that store configuration into TypeSpec's state map.
 * State writing is delegated to state-writers.ts.
 */

import type {
  DecoratorContext,
  DiagnosticTarget,
  Model,
  ModelProperty,
  Namespace,
  Operation,
} from "@typespec/compiler";
import type { Program } from "@typespec/compiler";
import { applySecurity } from "./security-config.js";
import type { $lib } from "./lib.js";
import { isSupportedProtocol } from "./constants/protocols.js";
import {
  linkPublishMessage,
  storeBindings,
  storeChannelState,
  storeCorrelationId,
  storeHeader,
  storeMessageConfig,
  storeMessageId,
  storeApiVersion,
  storeOperationId,
  storeOperationReply,
  storeOperationSecurityRef,
  storeOperationType,
  storeProtocolConfig,
  storeTags,
} from "./state-writers.js";
import type { Tag } from "./domain/models/asyncapi-document.js";
import type { ReplyAddress } from "./state.js";
import {
  classifyReplyAddress,
  extractConfigRecord,
  extractMessageConfig,
  normalizeTagItem,
  reportDiagnostic,
  reportUnsupportedProtocol,
  targetKindFormat,
  validateNonEmptyString,
  validatedDecorator,
} from "./decorator-helpers.js";
import { processBindings } from "./validation/binding-validator.js";
import type { BindingTargetKind } from "./constants/binding-versions.js";

// === DECORATORS ===

/** The code point of the first control character (C0 or DEL), which must not reach a channel key. */
function controlCodePointOf(value: string): number | undefined {
  for (let index = 0; index < value.length; index += 1) {
    const codePoint = value.codePointAt(index);
    if (codePoint !== undefined && (codePoint < 32 || codePoint === 127)) {
      return codePoint;
    }
  }
  return undefined;
}

/** `U+000A` for a code point. */
function codePointLabel(codePoint: number): string {
  return `U+${codePoint.toString(16).toUpperCase().padStart(4, "0")}`;
}

export function $channel(
  context: DecoratorContext,
  target: Operation,
  path: string,
  id?: string,
): void {
  const format = { operationName: target.name };
  if (!path || path.trim() === "") {
    reportDiagnostic(
      context,
      "missing-channel-path",
      target,
      format,
      path ? "blank" : "default",
    );
    return;
  }
  if (id === "") {
    reportDiagnostic(context, "invalid-channel-id", target, format);
    return;
  }
  for (const [field, value] of [
    ["address", path],
    ["ID", id ?? ""],
  ] as const) {
    const codePoint = controlCodePointOf(value);
    if (codePoint !== undefined) {
      reportDiagnostic(
        context,
        "invalid-channel-id",
        target,
        { ...format, field, codePoint: codePointLabel(codePoint) },
        "control-character",
      );
      return;
    }
  }
  storeChannelState(context.program, target, path, id);
}

export function $publish(
  context: DecoratorContext,
  target: Operation,
  config?: Model,
): void {
  storeOperationType(context.program, target, "publish", config?.name);
  linkPublishMessage(context.program, target, config);
}

export function $message(
  context: DecoratorContext,
  target: Model,
  config: unknown,
): void {
  validatedDecorator(context, target, config, {
    code: "invalid-message-config",
    format: { modelName: target.name },
    run: () => {
      storeMessageConfig(
        context.program,
        target,
        extractMessageConfig(config, target),
      );
    },
  });
}

/**
 * Build a `makeConfigDecorator` is to `$message` what `makeStringIdDecorator`
 * is to `$operationId`: a factory that wraps the validatedDecorator boilerplate
 * for decorators that take a single config object.
 */
function makeConfigDecorator<T>(
  code: keyof typeof $lib.diagnostics,
  format: (target: T) => Record<string, unknown>,
  run: (ctx: DecoratorContext, target: T, config: unknown) => void,
): (ctx: DecoratorContext, target: T, config: unknown) => void {
  return (ctx, target, config) =>
    validatedDecorator(ctx, target, config, {
      code,
      format: format(target),
      run: () => {
        run(ctx, target, config);
      },
    });
}

export const $protocol = makeConfigDecorator<Operation | Model>(
  "invalid-protocol-config",
  targetKindFormat,
  (ctx, target, cfg) => {
    const configRecord = extractConfigRecord(cfg);
    const protocol = configRecord.protocol as string | undefined;
    if (protocol && !isSupportedProtocol(protocol.toLowerCase())) {
      reportUnsupportedProtocol(ctx, target, protocol);
      return;
    }
    storeProtocolConfig(ctx.program, target, configRecord);
  },
);

export const $security = makeConfigDecorator<Operation | Namespace>(
  "invalid-security-config",
  targetKindFormat,
  (ctx, target, cfg) => {
    applySecurity(ctx, target, cfg);
  },
);

export function $subscribe(context: DecoratorContext, target: Operation): void {
  storeOperationType(context.program, target, "subscribe");
}

export function $tags(
  context: DecoratorContext,
  target: DiagnosticTarget,
  value: unknown,
): void {
  if (!value || !Array.isArray(value)) {
    reportDiagnostic(context, "invalid-tags-config", target);
    return;
  }

  const tags: Tag[] = [];
  for (const item of value) {
    const tag = normalizeTagItem(item);
    if (!tag) {
      reportDiagnostic(
        context,
        "invalid-tags-config",
        target,
        undefined,
        "non-string",
      );
      return;
    }
    tags.push(tag);
  }

  storeTags(context.program, target as Operation, tags);
}

export function $correlationId(
  context: DecoratorContext,
  target: Model | Operation,
  location: unknown,
): void {
  const isOperation = target.kind === "Operation";
  if (
    !validateNonEmptyString(
      location,
      context,
      target,
      isOperation
        ? "invalid-operation-correlationId-config"
        : "invalid-correlationId-config",
      isOperation ? { operationName: target.name } : { modelName: target.name },
    )
  ) {
    return;
  }

  storeCorrelationId(context.program, target, location);
}

function bindingTargetKind(kind: string): BindingTargetKind | undefined {
  if (kind === "Operation") {
    return "operation";
  }
  if (kind === "Model") {
    return "message";
  }
  if (kind === "Namespace") {
    return "server";
  }
  return undefined;
}

export function $bindings(
  context: DecoratorContext,
  target: Operation | Model | Namespace,
  value: unknown,
): void {
  if (!value || typeof value !== "object") {
    reportDiagnostic(context, "invalid-bindings-config", target, {
      targetKind: target.kind,
    });
    return;
  }

  const rawBindings = extractConfigRecord(value);
  const targetKind = bindingTargetKind(target.kind);
  const { bindings, issues } = processBindings(rawBindings, targetKind);

  for (const issue of issues) {
    reportDiagnostic(context, issue.code, target, issue.format);
  }

  storeBindings(context.program, target, bindings);
}

export function $header(
  context: DecoratorContext,
  target: Model | ModelProperty,
  name: unknown,
  value?: unknown,
): void {
  if (
    !validateNonEmptyString(name, context, target, "invalid-header-config", {
      targetKind: target.kind,
    })
  ) {
    return;
  }

  storeHeader(context.program, target, name, value);
}

export function $reply(
  context: DecoratorContext,
  target: Operation,
  replyModel: Model,
  address?: unknown,
): void {
  if (!replyModel.name) {
    return;
  }
  storeOperationReply(context.program, target, {
    address: replyAddressOf(context, target, address),
    messageName: replyModel.name,
  });
}

function replyAddressOf(
  context: DecoratorContext,
  target: Operation,
  address: unknown,
): ReplyAddress | undefined {
  if (typeof address !== "string" || address === "") {
    return undefined;
  }
  const classified = classifyReplyAddress(address);
  if (classified === undefined) {
    reportDiagnostic(context, "invalid-reply-address", target, { address });
  }
  return classified;
}

export const $operationId = makeStringIdDecorator<Operation>(
  "invalid-operation-id",
  (target) => ({ operationName: target.name }),
  (program, target, id) => {
    storeOperationId(program, target, id);
  },
);

export const $messageId = makeStringIdDecorator<Model>(
  "invalid-message-id",
  (target) => ({ modelName: target.name }),
  (program, target, id) => {
    storeMessageId(program, target, id);
  },
);

/**
 * Build a decorator that validates a non-empty string ID and stores it.
 * Used by `@operationId` and `@messageId`.
 */
function makeStringIdDecorator<T>(
  diagnosticCode: keyof typeof $lib.diagnostics,
  format: (target: T) => Record<string, unknown>,
  store: (program: Program, target: T, id: string) => void,
): (context: DecoratorContext, target: T, id: unknown) => void {
  return (context, target, id) => {
    if (
      !validateNonEmptyString(
        id,
        context,
        target,
        diagnosticCode,
        format(target),
      )
    ) {
      return;
    }
    store(context.program, target, id);
  };
}

export function $apiVersion(
  context: DecoratorContext,
  target: Namespace,
  version: unknown,
): void {
  if (!version || typeof version !== "string") {
    return;
  }
  storeApiVersion(context.program, target, version);
}

export function $operationSecurity(
  context: DecoratorContext,
  target: Operation,
  config: unknown,
): void {
  if (!config || typeof config !== "object") {
    return;
  }
  const c = config as Record<string, unknown>;
  const name = typeof c.name === "string" ? c.name : undefined;
  if (!name) {
    return;
  }
  const scopes = Array.isArray(c.scopes)
    ? c.scopes.filter((s): s is string => typeof s === "string")
    : undefined;
  storeOperationSecurityRef(context.program, target, {
    name,
    ...(scopes ? { scopes } : {}),
  });
}
