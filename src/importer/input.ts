import {
  type Document,
  LineCounter,
  parseDocument,
  visit,
  type YAMLError,
} from "yaml";
import { escapePointerToken } from "../domain/json-pointer.js";
import { fail, type ImportWarning } from "./diagnostics.js";

export type RecordValue = Record<string, unknown>;

export function child(pointer: string, key: string): string {
  return `${pointer}/${escapePointerToken(key)}`;
}

export function isRecord(value: unknown): value is RecordValue {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function object(value: unknown, pointer: string): RecordValue {
  if (!isRecord(value)) {
    fail(pointer, "Expected an object.");
  }
  return value;
}

export function entries(value: unknown, pointer: string): [string, unknown][] {
  return value === undefined ? [] : Object.entries(object(value, pointer));
}

export function text(value: unknown, pointer: string): string {
  if (typeof value !== "string" || value.length === 0) {
    fail(pointer, "Expected a non-empty string.");
  }
  return value;
}

export function list(value: unknown, pointer: string): unknown[] {
  if (!Array.isArray(value)) {
    fail(pointer, "Expected an array.");
  }
  return value;
}

export function optionalText(
  value: unknown,
  pointer: string,
): string | undefined {
  return value === undefined || value === "" ? undefined : text(value, pointer);
}

function decodeRef(ref: string, pointer: string): string[] {
  if (!ref.startsWith("#")) {
    fail(pointer, "External references are not supported.");
  }
  let fragment: string;
  try {
    fragment = decodeURIComponent(ref.slice(1));
  } catch {
    fail(pointer, "Malformed percent encoding in reference.");
  }
  if (fragment === "") {
    return [];
  }
  if (!fragment.startsWith("/")) {
    fail(pointer, "Expected a JSON Pointer fragment.");
  }
  return fragment
    .slice(1)
    .split("/")
    .map((token) => {
      if (/~(?![01])/u.test(token)) {
        fail(pointer, "Invalid JSON Pointer escape.");
      }
      return token.replaceAll("~1", "/").replaceAll("~0", "~");
    });
}

export function yamlIssueMessage(issue: YAMLError): string {
  const { code } = issue;
  const at = issue.linePos?.[0];
  if (at === undefined) {
    return `The input is not valid YAML or JSON: ${code}.`;
  }
  const line = String(at.line);
  const column = String(at.col);
  return `The input is not valid YAML or JSON: ${code} at line ${line}, column ${column}.`;
}

function unresolvedAlias(
  doc: Document.Parsed,
  lines: LineCounter,
): { line: number; col: number } | undefined {
  let position: { line: number; col: number } | undefined;
  visit(doc, {
    Alias: (_key, node) => {
      const start = node.range?.[0];
      if (
        position === undefined &&
        start !== undefined &&
        node.resolve(doc) === undefined
      ) {
        position = lines.linePos(start);
      }
    },
  });
  return position;
}

export class ImportDocument {
  readonly root: RecordValue;
  readonly warnings: ImportWarning[] = [];
  readonly referencedPointers = new Set<string>();

  constructor(source: string) {
    const lines = new LineCounter();
    const yaml = parseDocument(source, {
      version: "1.2",
      stringKeys: true,
      lineCounter: lines,
    });
    const yamlIssue = yaml.errors[0] ?? yaml.warnings[0];
    if (yamlIssue) {
      fail("", yamlIssueMessage(yamlIssue));
    }
    let data: unknown;
    try {
      data = yaml.toJS();
    } catch {
      const alias = unresolvedAlias(yaml, lines);
      if (alias === undefined) {
        fail(
          "",
          "YAML aliases could not be expanded: the document expands its aliases into too many values.",
        );
      }
      const line = String(alias.line);
      const column = String(alias.col);
      fail(
        "",
        `YAML aliases could not be expanded: the alias at line ${line}, column ${column} names no anchor that is set earlier in the document.`,
      );
    }
    this.root = object(data, "");
    if (
      typeof this.root.asyncapi !== "string" ||
      !/^3\.1\.\d+$/u.test(this.root.asyncapi)
    ) {
      fail("/asyncapi", "Only AsyncAPI 3.1 documents are supported.");
    }
    if (this.root.asyncapi !== "3.1.0") {
      this.warn(
        "/asyncapi",
        "The emitter writes AsyncAPI 3.1.0.",
        "normalized-value",
      );
    }
  }

  lookup(ref: unknown, at: string): { value: unknown; pointer: string } {
    const tokens = decodeRef(text(ref, at), at);
    let value: unknown = this.root;
    let pointer = "";
    for (const token of tokens) {
      pointer = child(pointer, token);
      if (
        typeof value !== "object" ||
        value === null ||
        (Array.isArray(value) && !/^(?:0|[1-9]\d*)$/u.test(token)) ||
        !Object.hasOwn(value, token)
      ) {
        fail(at, `Unresolved reference to ${pointer}.`);
      }
      value = Reflect.get(value, token);
    }
    return { value, pointer };
  }

  resolve(input: unknown, at: string): { value: RecordValue; pointer: string } {
    let value = object(input, at);
    let pointer = at;
    const seen = new Set([at]);
    while (Object.hasOwn(value, "$ref")) {
      const target = this.lookup(value.$ref, child(pointer, "$ref"));
      if (seen.has(target.pointer)) {
        fail(at, "Circular object reference.");
      }
      seen.add(target.pointer);
      this.referencedPointers.add(target.pointer);
      ({ pointer } = target);
      value = object(target.value, pointer);
    }
    return { value, pointer };
  }

  fields(value: RecordValue, at: string, supported: readonly string[]): void {
    for (const key of Object.keys(value)) {
      if (!supported.includes(key)) {
        this.warn(child(at, key), "Field is not imported.");
      }
    }
  }

  warn(
    pointer: string,
    message: string,
    code: ImportWarning["code"] = "unsupported-field",
  ): void {
    this.warnings.push({ code, pointer, message });
  }
}
