/**
 * `@security` configuration.
 *
 * Reads `{ name, scheme }` from a `#{}` value or a `{}` model expression,
 * rejects a missing or malformed scheme with a diagnostic that names the
 * expected shape, and stores a valid scheme for the security builder.
 */

import type { DecoratorContext } from "@typespec/compiler";
import {
  isValidSchemeType,
  VALID_SCHEME_TYPES,
} from "./domain/models/asyncapi-document.js";
import {
  extractConfigRecord,
  isModelConfig,
  modelToRecord,
  reportDiagnostic,
  type SecurityTarget,
  targetKindFormat,
} from "./decorator-helpers.js";
import { storeSecurityConfig } from "./state-writers.js";

interface SecurityConfigShape {
  name?: string;
  scheme?: Record<string, unknown>;
  fieldsOutsideScheme: string[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Read `{ name, scheme }` from a `#{}` value or a `{}` model expression. */
function readSecurityConfig(config: unknown): SecurityConfigShape {
  const record = extractConfigRecord(config);
  const schemeValue = record.scheme;
  return {
    name: typeof record.name === "string" ? record.name : undefined,
    scheme: isModelConfig(schemeValue)
      ? modelToRecord(schemeValue)
      : isRecord(schemeValue)
        ? schemeValue
        : undefined,
    fieldsOutsideScheme: Object.keys(record).filter(
      (key) => key !== "name" && key !== "scheme",
    ),
  };
}

/** Validate `@security(#{ name, scheme })` and store a well-formed scheme. */
export function applySecurity(
  context: DecoratorContext,
  target: SecurityTarget,
  config: unknown,
): void {
  const { name, scheme, fieldsOutsideScheme } = readSecurityConfig(config);
  if (!name) {
    reportDiagnostic(
      context,
      "invalid-security-config",
      target,
      targetKindFormat(target),
    );
    return;
  }
  if (!scheme || Object.keys(scheme).length === 0) {
    reportDiagnostic(
      context,
      "missing-security-scheme",
      target,
      { schemeName: name, inlineFields: fieldsOutsideScheme.join(", ") },
      fieldsOutsideScheme.length > 0 ? "inline-fields" : "default",
    );
    return;
  }
  const schemeType = scheme.type;
  if (typeof schemeType !== "string" || !isValidSchemeType(schemeType)) {
    reportDiagnostic(context, "invalid-security-scheme-type", target, {
      schemeType: String(schemeType),
      validTypes: [...VALID_SCHEME_TYPES].join(", "),
    });
    return;
  }
  storeSecurityConfig(context.program, target, {
    name,
    scheme: { ...scheme, type: schemeType },
  });
}
