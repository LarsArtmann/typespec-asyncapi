import { spawnSync } from "node:child_process";
import {
  cp,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import pkg from "../../package.json" with { type: "json" };
import { fileErrorMessage } from "../../src/importer/diagnostics.js";
import { importerBin as bin, runBin, spawnCli } from "./cli-test-utils.js";

function run(...args: string[]) {
  return runBin(bin, ...args);
}

function failure(message: string) {
  return {
    status: 1,
    stdout: "",
    stderr: `typespec-asyncapi-import: ${message}\n`,
  };
}

async function inScratchDir(
  check: (dir: string) => Promise<void>,
): Promise<void> {
  const dir = await mkdtemp(join(tmpdir(), "asyncapi-import-"));
  try {
    await check(dir);
  } finally {
    await rm(dir, { force: true, recursive: true });
  }
}

describe("published importer command", () => {
  it("prints the version of its package", () => {
    expect(run("--version")).toMatchObject({
      status: 0,
      stdout: `${pkg.version}\n`,
      stderr: "",
    });
  }, 35_000);

  it("prints the version even when --help is given too", () => {
    for (const args of [
      ["--version", "--help"],
      ["--help", "--version"],
    ]) {
      expect(run(...args)).toMatchObject({
        status: 0,
        stdout: `${pkg.version}\n`,
        stderr: "",
      });
    }
  }, 35_000);

  it("implements help and rejects invalid arguments", () => {
    expect(run("--help")).toMatchObject({
      status: 0,
      stdout: expect.stringContaining("--namespace"),
      stderr: "",
    });
    expect(
      run("input.yml", "extra.yml", "--output-dir", "unused"),
    ).toMatchObject({
      status: 1,
      stderr: expect.stringContaining("Expected one input path"),
    });
  }, 35_000);

  it("only requires OpenAPI3 when converting schemas", async () => {
    const dir = await mkdtemp(join(tmpdir(), "asyncapi-import-"));
    try {
      const repo = fileURLToPath(new URL("../../", import.meta.url));
      const modules = join(dir, "node_modules");
      await mkdir(join(modules, "@typespec"), { recursive: true });
      for (const name of ["@typespec/compiler", "yaml"]) {
        await symlink(
          join(repo, "node_modules", name),
          join(modules, name),
          "junction",
        );
      }
      await writeFile(join(dir, "package.json"), '{"type":"module"}');
      await cp(join(repo, "dist", "src"), join(dir, "src"), {
        recursive: true,
      });
      const command = join(dir, "src", "importer", "cli.js");
      expect(runBin(command, "--help")).toMatchObject({
        status: 0,
        stderr: "",
      });

      const schemaFree = join(dir, "schema-free.yaml");
      await writeFile(
        schemaFree,
        "asyncapi: 3.1.0\ninfo: { title: Events, version: '1' }",
      );
      expect(
        runBin(command, schemaFree, "--output-dir", join(dir, "empty")),
      ).toMatchObject({
        status: 0,
        stderr: "",
      });

      const needsConverter = async (name: string, document: string) => {
        const input = join(dir, name);
        await writeFile(input, document);
        expect(
          runBin(command, input, "--output-dir", join(dir, name)),
        ).toMatchObject({
          status: 1,
          stderr: expect.stringContaining("pnpm add -D @typespec/openapi3"),
        });
      };
      await needsConverter(
        "unused-schema.yaml",
        "asyncapi: 3.1.0\ninfo: { title: Events, version: '1' }\ncomponents:\n  schemas:\n    Unused: { type: object }\n",
      );
      await needsConverter(
        "inline-payload.yaml",
        [
          "asyncapi: 3.1.0",
          "info: { title: Events, version: '1' }",
          "channels:",
          "  c:",
          "    address: c",
          "    messages:",
          "      m:",
          "        payload: { type: object }",
          "operations:",
          "  send:",
          "    action: send",
          "    channel:",
          "      $ref: '#/channels/c'",
          "",
        ].join("\n"),
      );

      const skipsConverter = async (name: string, document: string) => {
        const input = join(dir, name);
        await writeFile(input, document);
        const output = join(dir, "unused-message-out");
        expect(runBin(command, input, "--output-dir", output)).toMatchObject({
          status: 0,
          stderr: expect.stringContaining(
            "warning unsupported-field #/components/messages/Unused",
          ),
        });
        await expect(
          readFile(join(output, "main.tsp"), "utf8"),
        ).resolves.not.toContain("payload");
      };
      await skipsConverter(
        "unused-message.yaml",
        "asyncapi: 3.1.0\ninfo: { title: Events, version: '1' }\ncomponents:\n  messages:\n    Unused:\n      payload: { type: object }\n",
      );

      const fixture = fileURLToPath(
        new URL("fixtures/account-events.yaml", import.meta.url),
      );
      const output = join(dir, "with-schemas");
      expect(runBin(command, fixture, "--output-dir", output)).toMatchObject({
        status: 1,
        stderr: expect.stringContaining("pnpm add -D @typespec/openapi3"),
      });
      await expect(readFile(join(output, "main.tsp"))).rejects.toMatchObject({
        code: "ENOENT",
      });
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  }, 35_000);

  it("creates output, warns on stderr, and refuses to overwrite", async () => {
    const dir = await mkdtemp(join(tmpdir(), "asyncapi-import-"));
    try {
      const input = fileURLToPath(
        new URL("fixtures/account-events.yaml", import.meta.url),
      );
      const output = join(dir, "nested", "output");
      const args = [
        input,
        "--output-dir",
        output,
        "--namespace",
        "CLI Service",
      ];
      expect(run(...args)).toMatchObject({
        status: 0,
        stdout: "",
        stderr:
          'warning normalized-value: Namespace "CLI Service" is emitted as "CLI_Service".\n',
      });
      const file = join(output, "main.tsp");
      const saved = await readFile(file, "utf8");
      expect(saved).toContain("namespace CLI_Service;");
      expect(
        saved.match(/@channel\("accounts\/registered", "registrations"\)/gu),
      ).toHaveLength(2);
      const sentinel = "// Existing file must remain unchanged.\n";
      await writeFile(file, sentinel, "utf8");
      expect(run(...args)).toMatchObject({
        status: 1,
        stderr: expect.stringContaining("Refusing to overwrite"),
      });
      await expect(readFile(file, "utf8")).resolves.toBe(sentinel);
      await expect(readdir(output)).resolves.toStrictEqual(["main.tsp"]);
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  }, 35_000);

  it("copies the output when the filesystem has no hard links", async () => {
    const dir = await mkdtemp(join(tmpdir(), "asyncapi-import-"));
    try {
      const preload = join(dir, "no-links.mjs");
      await writeFile(
        preload,
        `import fs from "node:fs/promises";
import { syncBuiltinESMExports } from "node:module";
fs.link = async () => {
  throw Object.assign(new Error("cross-device"), { code: "EXDEV" });
};
syncBuiltinESMExports();
`,
      );
      const runWithoutLinks = (...args: string[]) =>
        spawnCli(["--import", preload, bin, ...args]);
      const input = join(dir, "input.yaml");
      await writeFile(
        input,
        "asyncapi: 3.1.0\ninfo: { title: Events, version: '1' }",
      );
      const output = join(dir, "output");
      const args = [input, "--output-dir", output];
      expect(runWithoutLinks(...args)).toMatchObject({
        status: 0,
        stderr: "",
      });
      await expect(
        readFile(join(output, "main.tsp"), "utf8"),
      ).resolves.toContain("namespace Events;");
      const sentinel = "// Existing file must remain unchanged.\n";
      await writeFile(join(output, "main.tsp"), sentinel, "utf8");
      expect(runWithoutLinks(...args)).toMatchObject({
        status: 1,
        stderr: expect.stringContaining("Refusing to overwrite"),
      });
      await expect(readFile(join(output, "main.tsp"), "utf8")).resolves.toBe(
        sentinel,
      );
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  }, 35_000);

  it("cleans up a partial write and lets the import be retried", async () => {
    const dir = await mkdtemp(join(tmpdir(), "asyncapi-import-"));
    try {
      const input = join(dir, "input.yaml");
      await writeFile(
        input,
        "asyncapi: 3.1.0\ninfo: { title: Events, version: '1' }",
      );
      const output = join(dir, "output");
      const args = [input, "--output-dir", output];
      const preload = `
        import fs from "node:fs/promises";
        import { syncBuiltinESMExports } from "node:module";
        const writeFile = fs.writeFile;
        fs.writeFile = async (target, _source, options) => {
          await writeFile(target, "partial output", options);
          throw Object.assign(new Error("Simulated disk full"), { code: "ENOSPC" });
        };
        syncBuiltinESMExports();
      `;
      const nodeArgs = [
        "--import",
        `data:text/javascript,${encodeURIComponent(preload)}`,
        bin,
        ...args,
      ];
      expect(
        spawnSync("node", nodeArgs, { encoding: "utf8", timeout: 15_000 }),
      ).toMatchObject({
        status: 1,
        stderr: expect.stringContaining("Simulated disk full"),
      });
      await expect(readdir(output)).resolves.toStrictEqual([]);

      expect(run(...args)).toMatchObject({ status: 0, stderr: "" });
      await expect(
        readFile(join(output, "main.tsp"), "utf8"),
      ).resolves.toContain("namespace Events;");
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  }, 35_000);

  it("does not write anything for malformed input or external references", async () => {
    const dir = await mkdtemp(join(tmpdir(), "asyncapi-import-"));
    try {
      const file = join(dir, "input.yaml");
      const output = join(dir, "output");
      for (const [source, error] of [
        ["asyncapi: [", /BAD_INDENT at line 1, column 12/u],
        [
          "asyncapi: 3.1.0\ninfo: { title: Events, version: '1' }\nservers:\n  server:\n    $ref: https://example.test/server.yaml",
          /External references/u,
        ],
      ] as const) {
        await writeFile(file, source);
        expect(run(file, "--output-dir", output)).toMatchObject({
          status: 1,
          stderr: expect.stringMatching(error),
        });
        await expect(readFile(join(output, "main.tsp"))).rejects.toMatchObject({
          code: "ENOENT",
        });
      }
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  }, 35_000);

  it("prints whole-file errors without a pointer", async () => {
    const dir = await mkdtemp(join(tmpdir(), "asyncapi-import-"));
    try {
      const file = join(dir, "input.yaml");
      const output = join(dir, "output");
      for (const [source, stderr] of [
        [
          "asyncapi: 3.1.0\ninfo: *missing\n",
          "typespec-asyncapi-import: YAML aliases could not be expanded: the alias at line 2, column 7 names no anchor that is set earlier in the document.\n",
        ],
        [
          "asyncapi: 3.1.0\ninfo: { title: Events, version: '1' }\nservers:\n  s:\n    host: h.example.test\n    protocol: carrier-pigeon\n",
          "typespec-asyncapi-import #/servers/s/protocol: Server protocol is not supported by the emitter.\n",
        ],
      ] as const) {
        await writeFile(file, source);
        expect(run(file, "--output-dir", output)).toMatchObject({
          status: 1,
          stderr,
        });
      }
      await expect(readFile(join(output, "main.tsp"))).rejects.toMatchObject({
        code: "ENOENT",
      });
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  }, 35_000);
});

describe("namespace warnings", () => {
  it("warns about a rewritten --namespace and still writes the file", async () => {
    await inScratchDir(async (dir) => {
      const input = join(dir, "input.yaml");
      await writeFile(
        input,
        "asyncapi: 3.1.0\ninfo: { title: Events, version: '1' }",
      );
      const output = join(dir, "output");
      expect(
        run(input, "--output-dir", output, "--namespace", "1abc"),
      ).toMatchObject({
        status: 0,
        stdout: "",
        stderr:
          'warning normalized-value: Namespace "1abc" is emitted as "Service_1abc".\n',
      });
      await expect(
        readFile(join(output, "main.tsp"), "utf8"),
      ).resolves.toContain("namespace Service_1abc;");
    });
  }, 35_000);

  it("names the title as the source of a rewritten namespace", async () => {
    await inScratchDir(async (dir) => {
      const input = join(dir, "input.yaml");
      await writeFile(
        input,
        "asyncapi: 3.1.0\ninfo: { title: Account Notifications, version: '1' }",
      );
      const output = join(dir, "output");
      expect(run(input, "--output-dir", output)).toMatchObject({
        status: 0,
        stdout: "",
        stderr:
          'warning normalized-value #/info/title: Namespace "Account Notifications" is emitted as "Account_Notifications".\n',
      });
      await expect(
        readFile(join(output, "main.tsp"), "utf8"),
      ).resolves.toContain("namespace Account_Notifications;");
    });
  }, 35_000);
});

describe("input file errors", () => {
  it("names the missing file and what to pass instead", async () => {
    await inScratchDir(async (dir) => {
      const input = join(dir, "missing.yaml");
      expect(run(input, "--output-dir", join(dir, "output"))).toMatchObject(
        failure(
          `Cannot read '${input}': no such file; pass the path of an existing AsyncAPI 3.1 YAML or JSON file.`,
        ),
      );
      await expect(readdir(dir)).resolves.toStrictEqual([]);
    });
  }, 35_000);

  it("names the directory and that a file is required", async () => {
    await inScratchDir(async (dir) => {
      const input = join(dir, "input");
      await mkdir(input);
      expect(run(input, "--output-dir", join(dir, "output"))).toMatchObject(
        failure(
          `Cannot read '${input}': it is a directory; pass the path of a file.`,
        ),
      );
    });
  }, 35_000);

  it("keeps the message of Node for any other read error", async () => {
    await inScratchDir(async (dir) => {
      const input = join(dir, "input.yaml");
      await writeFile(input, "asyncapi: 3.1.0\n");
      const preload = `
        import fs from "node:fs/promises";
        import { syncBuiltinESMExports } from "node:module";
        fs.readFile = async () => {
          throw Object.assign(new Error("Simulated I/O error"), { code: "EIO" });
        };
        syncBuiltinESMExports();
      `;
      expect(
        spawnCli([
          "--import",
          `data:text/javascript,${encodeURIComponent(preload)}`,
          bin,
          input,
          "--output-dir",
          join(dir, "output"),
        ]),
      ).toMatchObject({
        status: 1,
        stderr: "typespec-asyncapi-import: Simulated I/O error\n",
      });
    });
  }, 35_000);

  describe.skipIf(process.platform === "win32" || process.getuid?.() === 0)(
    "a file without read permission",
    () => {
      it("names the unreadable file and how to make it readable", async () => {
        await inScratchDir(async (dir) => {
          const input = join(dir, "input.yaml");
          await writeFile(input, "asyncapi: 3.1.0\n", { mode: 0o000 });
          expect(run(input, "--output-dir", join(dir, "output"))).toMatchObject(
            failure(
              `Cannot read '${input}': permission denied; make the file readable.`,
            ),
          );
        });
      }, 35_000);
    },
  );
});

describe("fileErrorMessage", () => {
  it.each([
    [
      "ENOENT",
      "no such file; pass the path of an existing AsyncAPI 3.1 YAML or JSON file",
    ],
    ["EISDIR", "it is a directory; pass the path of a file"],
    ["EACCES", "permission denied; make the file readable"],
  ])("maps %s to one sentence", (code, reason) => {
    expect(fileErrorMessage(code, "/x/api.yaml")).toBe(
      `Cannot read '/x/api.yaml': ${reason}.`,
    );
  });

  it("leaves every other error to its own message", () => {
    expect(fileErrorMessage("EIO", "/x/api.yaml")).toBeUndefined();
    expect(fileErrorMessage(undefined, "/x/api.yaml")).toBeUndefined();
  });
});

describe("input that does not parse", () => {
  it("reports the code and position of a tab indentation without its line", async () => {
    await inScratchDir(async (dir) => {
      const input = join(dir, "input.yaml");
      await writeFile(input, "asyncapi: 3.1.0\ninfo:\n\ttitle: Events\n");
      expect(run(input, "--output-dir", join(dir, "output"))).toMatchObject(
        failure(
          "The input is not valid YAML or JSON: TAB_AS_INDENT at line 3, column 1.",
        ),
      );
      await expect(readdir(dir)).resolves.toStrictEqual(["input.yaml"]);
    });
  }, 35_000);

  it.each([
    [
      "a YAML parse error",
      "2749193b9fa877c2822633801f13303c6cf9808e95d3434f4b968d408a481eee051e4102e6822adf2b879f2e7d48d48b120b8ce82cf4eeac34361e33336508d3",
      "The input is not valid YAML or JSON: MISSING_CHAR at line 1, column 61.",
    ],
    [
      "an alias without an anchor",
      "2ab0d5fa9fc4e98eb3d8fda2c7ec91b6db80a5caef94b9de83a8cdf297bce186abd0f59abfe489aed3f89dc2e78cb1d6fba0c5ea8fb4d9fea3c8ed92b7dc81a6",
      "YAML aliases could not be expanded: the alias at line 1, column 1 names no anchor that is set earlier in the document.",
    ],
  ])(
    "does not echo 64 binary bytes in %s",
    async (_case, bytes, message) => {
      await inScratchDir(async (dir) => {
        const input = join(dir, "input.yaml");
        await writeFile(input, Buffer.from(bytes, "hex"));
        expect(run(input, "--output-dir", join(dir, "output"))).toMatchObject(
          failure(message),
        );
      });
    },
    35_000,
  );
});
