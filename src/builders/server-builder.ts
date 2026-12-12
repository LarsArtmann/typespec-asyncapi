/**
 * Server Builder
 *
 * Builds AsyncAPI server objects from @server decorator state.
 */

import type {
  ProtocolBindings,
  SecurityRequirement,
  ServerObject,
  ServerVariable,
  Tag,
} from "../domain/models/asyncapi-document.js";
import { getOwn, setOwn } from "../domain/name-map.js";
import type { ServerConfigData } from "../state.js";
import { normalizeProtocol } from "../constants/protocols.js";
import type { BuilderFn } from "./types.js";

/** Extract a server variable from raw config: a string or number value is its default, `values` maps to `enum` (TypeSpec reserves `enum`). */
function buildServerVar(rawVar: unknown): ServerVariable {
  if (typeof rawVar === "string" || typeof rawVar === "number") {
    return { default: String(rawVar) };
  }
  if (rawVar === null || typeof rawVar !== "object") {
    return {};
  }
  const raw = rawVar as Record<string, unknown>;
  const result: ServerVariable = {};
  const enumSource = Array.isArray(raw.values)
    ? (raw.values as string[])
    : Array.isArray(raw.enum)
      ? (raw.enum as string[])
      : undefined;
  if (enumSource) {
    result.enum = enumSource;
  }
  if (raw.default !== undefined) {
    result.default = raw.default as string;
  }
  if (raw.description !== undefined) {
    result.description = raw.description as string;
  }
  if (raw.examples !== undefined) {
    result.examples = raw.examples as string[];
  }
  return result;
}

/** Normalize security to an array of SecurityRequirement objects. */
function normalizeSecurity(
  security: unknown,
): SecurityRequirement[] | undefined {
  if (Array.isArray(security)) {
    return security as SecurityRequirement[];
  }
  if (security && typeof security === "object") {
    return [security] as SecurityRequirement[];
  }
  return undefined;
}

/** Convert a stored server config entry into a ServerObject. */
function buildServerObject(
  entry: ServerConfigData,
  namespaceBindings: ProtocolBindings | undefined,
  namespaceTags: Tag[] | undefined,
): ServerObject {
  const server: ServerObject = {
    ...(entry.description === undefined
      ? {}
      : { description: entry.description }),
    host: entry.url,
    protocol: normalizeProtocol(entry.protocol),
  };

  const varMatches = entry.url.match(/\{(?<var>[^}]+)\}/gu);
  if (varMatches && varMatches.length > 0) {
    const vars: Record<string, ServerVariable> = {};
    for (const match of varMatches) {
      const varName = match.slice(1, -1);
      const rawVar = entry.variables
        ? getOwn(entry.variables, varName)
        : undefined;
      setOwn(vars, varName, buildServerVar(rawVar));
    }
    server.variables = vars;
  }

  if (entry.protocolVersion !== undefined) {
    server.protocolVersion = entry.protocolVersion;
  }
  if (entry.pathname !== undefined) {
    server.pathname = entry.pathname;
  }
  const security = normalizeSecurity(entry.security);
  if (security && security.length > 0) {
    server.security = security;
  }

  if (namespaceBindings && Object.keys(namespaceBindings).length > 0) {
    server.bindings = namespaceBindings;
  }

  if (namespaceTags && namespaceTags.length > 0) {
    server.tags = namespaceTags;
  }

  return server;
}

/** Build all servers from state. */
export const buildServers: BuilderFn = (state, ctx) => {
  for (const [type, data] of state.servers) {
    const serverEntries = Array.isArray(data) ? data : [data];
    const namespaceBindings = state.protocolBindings.get(type);
    const namespaceTags = state.tags.get(type);
    for (const entry of serverEntries) {
      setOwn(
        ctx.servers,
        entry.name,
        buildServerObject(entry, namespaceBindings, namespaceTags),
      );
    }
  }
};

/** Build reusable server definitions from state into components.servers. */
export const buildReusableServers: BuilderFn = (state, ctx) => {
  for (const [type, entries] of state.reusableServers) {
    for (const entry of entries) {
      setOwn(
        ctx.reusableServers,
        entry.name,
        buildServerObject(
          entry,
          state.protocolBindings.get(type),
          state.tags.get(type),
        ),
      );
    }
  }
};
