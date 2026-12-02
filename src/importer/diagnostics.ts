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
