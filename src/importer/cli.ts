#!/usr/bin/env node
import { constants } from "node:fs";
import {
  copyFile,
  link,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { parseArgs } from "node:util";
import { importAsyncAPI } from "./convert.js";
import {
  errorCodeOf,
  fileErrorMessage,
  ImportInputError,
} from "./diagnostics.js";

const usage = `Usage: typespec-asyncapi-import <path> --output-dir <directory> [--namespace <name>]

Import a local AsyncAPI 3.1 YAML or JSON description into main.tsp.
Options:
  --output-dir   Directory for the generated file (required).
  --namespace    Override the namespace derived from the API title.
  --version      Print the version of the installed package and exit.
  --help         Show this help.`;

/** Filesystems without hard links (`EXDEV`, `EPERM`, ...) fall back to an exclusive copy. */
const COPY_ON_LINK_ERROR = new Set(["EPERM", "ENOTSUP", "ENOSYS", "EXDEV"]);

async function publish(staged: string, target: string): Promise<void> {
  try {
    await link(staged, target);
  } catch (error) {
    if (!COPY_ON_LINK_ERROR.has(errorCodeOf(error) ?? "")) {
      throw error;
    }
    await copyFile(staged, target, constants.COPYFILE_EXCL);
  }
}

function ownPackageVersion(): string {
  const manifest = createRequire(import.meta.url)("../../../package.json") as {
    version: string;
  };
  return manifest.version;
}

async function readInput(input: string): Promise<string> {
  try {
    return await readFile(input, "utf8");
  } catch (error) {
    const message = fileErrorMessage(errorCodeOf(error), input);
    if (message === undefined) {
      throw error;
    }
    throw new Error(message, { cause: error });
  }
}

function locationOf(pointer: string): string {
  return pointer === "" ? "" : ` #${pointer}`;
}

async function main(): Promise<void> {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      help: { type: "boolean" },
      version: { type: "boolean" },
      "output-dir": { type: "string" },
      namespace: { type: "string" },
    },
  });
  if (values.version) {
    console.log(ownPackageVersion());
    return;
  }
  if (values.help) {
    console.log(usage);
    return;
  }
  const outputDir = values["output-dir"];
  const [input] = positionals;
  if (!input || positionals.length !== 1 || !outputDir) {
    throw new Error(`Expected one input path and --output-dir.\n${usage}`);
  }
  const result = await importAsyncAPI(await readInput(input), values.namespace);
  for (const warning of result.warnings) {
    console.error(
      `warning ${warning.code}${locationOf(warning.pointer)}: ${warning.message}`,
    );
  }
  await mkdir(outputDir, { recursive: true });
  const target = path.join(outputDir, "main.tsp");
  const tempDir = await mkdtemp(
    path.join(outputDir, ".typespec-asyncapi-import-"),
  );
  try {
    const staged = path.join(tempDir, "main.tsp");
    await writeFile(staged, result.source, { encoding: "utf8", flag: "wx" });
    // A hard link publishes the complete file without replacing an existing target.
    await publish(staged, target).catch((error: unknown) => {
      if (errorCodeOf(error) === "EEXIST") {
        throw new Error(`Refusing to overwrite ${target}.`, { cause: error });
      }
      throw error;
    });
  } finally {
    await rm(tempDir, { recursive: true, force: true });
  }
}

// oxlint-disable-next-line node/no-top-level-await -- The executable is not a library entry point.
await main().catch((error: unknown) => {
  const location =
    error instanceof ImportInputError ? locationOf(error.pointer) : "";
  console.error(
    `typespec-asyncapi-import${location}: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exitCode = 1;
});
