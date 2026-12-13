import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import pkg from "../../package.json" with { type: "json" };

/** Absolute path of the published import command inside the repository. */
export const importerBin = fileURLToPath(
  new URL(`../../${pkg.bin["typespec-asyncapi-import"]}`, import.meta.url),
);

/** The Node binary that runs the CLI. The coverage run executes the tests under Bun, which must not run the CLI. */
export const cliRuntime = "Bun" in globalThis ? "node" : process.execPath;

/** Run a Node entry point to completion and capture its output. */
export function spawnCli(args: string[]) {
  return spawnSync(cliRuntime, args, {
    encoding: "utf8",
    timeout: 15_000,
  });
}

export function runBin(command: string, ...args: string[]) {
  return spawnCli([command, ...args]);
}
