import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import pkg from "../../package.json" with { type: "json" };

/** Absolute path of the published import command inside the repository. */
export const importerBin = fileURLToPath(
  new URL(`../../${pkg.bin["typespec-asyncapi-import"]}`, import.meta.url),
);

/** Run a Node entry point to completion and capture its output. */
export function runBin(command: string, ...args: string[]) {
  return spawnSync(process.execPath, [command, ...args], {
    encoding: "utf8",
    timeout: 15_000,
  });
}
