/**
 * The `version` emitter option decides what `info.version` says.
 *
 * An emitter option comes from `tspconfig.yaml`, where an unquoted number stays a number.
 * The value `version: 1.10` reaches the emitter as 1.1, and AsyncAPI requires a string there.
 * The emitter writes a number as text and reports what it read; any other value is not a version and is ignored.
 */

import type { Diagnostic } from "@typespec/compiler";
import type { AsyncAPIEmitterOptions } from "../../src/infrastructure/configuration/asyncAPIEmitterOptions.js";
import {
  compileAsyncAPI,
  compileAsyncAPISpecRaw,
} from "../utils/test-helpers.js";
import { validateAsyncAPIDocument } from "../utils/schema-validator.js";

const SOURCE = `@channel("events") op send(): string;`;

function untyped(options: Record<string, unknown>): AsyncAPIEmitterOptions {
  return options as unknown as AsyncAPIEmitterOptions;
}

function compileWithVersion(version: unknown) {
  return compileAsyncAPI(SOURCE, untyped({ version }));
}

function versionWarnings(diagnostics: readonly Diagnostic[]) {
  return diagnostics.filter((d) => d.code?.endsWith("/non-string-version"));
}

describe("info.version", () => {
  it("writes a string version as given and reports nothing", async () => {
    const { asyncApiDoc, diagnostics } = await compileWithVersion("1.10.0");
    expect(asyncApiDoc!.info.version).toBe("1.10.0");
    expect(versionWarnings(diagnostics)).toHaveLength(0);
  });

  it("writes a number as text and reports what it read", async () => {
    const { asyncApiDoc, diagnostics } = await compileWithVersion(1.1);
    expect(asyncApiDoc!.info.version).toBe("1.1");
    validateAsyncAPIDocument(asyncApiDoc!);

    const warnings = versionWarnings(diagnostics);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]!.severity).toBe("warning");
    expect(warnings[0]!.message).toContain(`'version' is the number 1.1`);
    expect(warnings[0]!.message).toContain(`version: "1.10.0"`);
  });

  it("writes an integer the same way", async () => {
    const { asyncApiDoc, diagnostics } = await compileWithVersion(2);
    expect(asyncApiDoc!.info.version).toBe("2");
    validateAsyncAPIDocument(asyncApiDoc!);
    expect(versionWarnings(diagnostics)).toHaveLength(1);
  });

  it("keeps the text a string in the written JSON", async () => {
    const raw = await compileAsyncAPISpecRaw(
      SOURCE,
      untyped({ version: 1.1, "file-type": "json" }),
    );
    const written = JSON.parse([...raw.outputFiles.values()][0] as string);
    expect(written.info.version).toBe("1.1");
  });

  it("ignores a value that is not a string or a number and reports it", async () => {
    const { asyncApiDoc, diagnostics } = await compileAsyncAPI(
      `@apiVersion("2.0")\nnamespace Service;\n${SOURCE}`,
      untyped({ version: true }),
    );
    expect(asyncApiDoc!.info.version).toBe("2.0");
    validateAsyncAPIDocument(asyncApiDoc!);

    const warnings = versionWarnings(diagnostics);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]!.message).toContain(`'version' is a boolean`);
    expect(warnings[0]!.message).toContain(`info.version is "2.0"`);
  });
});
