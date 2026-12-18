export interface ImportWarning {
  code: "unsupported-field" | "normalized-value";
  pointer: string;
  message: string;
}

export class ImportInputError extends Error {
  readonly pointer: string;

  constructor(pointer: string, message: string) {
    super(message);
    this.name = "ImportInputError";
    this.pointer = pointer;
  }
}

export function fail(pointer: string, message: string): never {
  throw new ImportInputError(pointer, message);
}

export function errorCodeOf(error: unknown): string | undefined {
  if (!(error instanceof Error) || !("code" in error)) {
    return undefined;
  }
  return typeof error.code === "string" ? error.code : undefined;
}

const fileErrors: ReadonlyMap<string, (path: string) => string> = new Map([
  [
    "ENOENT",
    (path): string =>
      `Cannot read '${path}': no such file; pass the path of an existing AsyncAPI 3.1 YAML or JSON file.`,
  ],
  [
    "EISDIR",
    (path): string =>
      `Cannot read '${path}': it is a directory; pass the path of a file.`,
  ],
  [
    "EACCES",
    (path): string =>
      `Cannot read '${path}': permission denied; make the file readable.`,
  ],
]);

export function fileErrorMessage(
  code: string | undefined,
  path: string,
): string | undefined {
  return code === undefined ? undefined : fileErrors.get(code)?.(path);
}
