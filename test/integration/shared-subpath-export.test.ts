import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { cp, mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import pkg from "../../package.json" with { type: "json" };

const repoRoot = fileURLToPath(new URL("../../", import.meta.url));
const isBuilt = existsSync(join(repoRoot, "dist", "src", "shared", "index.js"));

const consumerProgram = `
  import "@lars-artmann/typespec-asyncapi";

  using TypeSpec.AsyncAPI;

  namespace Demo;

  model Order {
    id: string;
    total: decimal;
    items: string[];
  }

  @channel("orders")
  op placeOrder(): Order;
`;

const consumerEmitter = `
  import { writeFileSync } from "node:fs";
  import { generateSchemas } from "@lars-artmann/typespec-asyncapi/shared";

  export async function $onEmit(context) {
    writeFileSync("emitted.json", JSON.stringify(generateSchemas(context)));
  }
`;

const consumerScript = `
  import { readFile } from "node:fs/promises";
  import { resolve } from "node:path";
  import { compile, NodeHost } from "@typespec/compiler";

  const shared = await import("@lars-artmann/typespec-asyncapi/shared");
  const program = await compile(NodeHost, "main.tsp", {
    emit: [resolve("shared-emitter.mjs")],
  });
  console.log(
    JSON.stringify({
      sharedUrl: import.meta.resolve("@lars-artmann/typespec-asyncapi/shared"),
      exports: Object.keys(shared).sort(),
      intrinsic: shared.intrinsicToSchema("int32"),
      extracted: shared.extractValue({
        kind: "declaration",
        value: { type: "string" },
      }),
      emitter: typeof shared.AsyncAPISchemaEmitter,
      diagnostics: program.diagnostics.map((diagnostic) => diagnostic.code),
      schemas: JSON.parse(await readFile("emitted.json", "utf8")),
    }),
  );
`;

interface ConsumerReport {
  readonly sharedUrl: string;
  readonly exports: string[];
  readonly intrinsic: unknown;
  readonly extracted: unknown;
  readonly emitter: string;
  readonly diagnostics: unknown[];
  readonly schemas: Record<string, unknown>;
}

async function installPublishedPackage(dir: string): Promise<string> {
  const modules = join(dir, "node_modules");
  const installed = join(modules, pkg.name);
  await mkdir(dirname(installed), { recursive: true });
  await cp(join(repoRoot, "package.json"), join(installed, "package.json"));
  for (const entry of pkg.files) {
    await cp(join(repoRoot, entry), join(installed, entry), {
      recursive: true,
    });
  }
  await mkdir(join(modules, "@typespec"), { recursive: true });
  for (const dependency of [
    ...Object.keys(pkg.dependencies),
    ...Object.keys(pkg.peerDependencies),
  ]) {
    await symlink(
      join(repoRoot, "node_modules", dependency),
      join(modules, dependency),
      "junction",
    );
  }
  await writeFile(join(dir, "package.json"), '{"type":"module"}');
  await writeFile(join(dir, "main.tsp"), consumerProgram);
  await writeFile(join(dir, "shared-emitter.mjs"), consumerEmitter);
  await writeFile(join(dir, "consumer.mjs"), consumerScript);
  return installed;
}

describe.skipIf(!isBuilt)(
  "published package: an external consumer resolves the shared entry (skipped when dist/ is not built)",
  () => {
    describe("through the package exports map", () => {
      it("imports @lars-artmann/typespec-asyncapi/shared from dist/ and generates schemas with it", async () => {
        await mkdir(join(repoRoot, ".cache"), { recursive: true });
        const dir = await mkdtemp(join(repoRoot, ".cache", "shared-consumer-"));
        try {
          const installed = await installPublishedPackage(dir);
          const run = spawnSync("node", ["consumer.mjs"], {
            cwd: dir,
            encoding: "utf8",
            timeout: 60_000,
          });
          expect(run.stderr).toBe("");
          expect(run.status).toBe(0);

          const report = JSON.parse(run.stdout) as ConsumerReport;
          expect(report.sharedUrl).toBe(
            pathToFileURL(join(installed, "dist", "src", "shared", "index.js"))
              .href,
          );
          expect(report.exports).toStrictEqual([
            "AsyncAPISchemaEmitter",
            "extractValue",
            "generateSchemas",
            "intrinsicToSchema",
          ]);
          expect(report.emitter).toBe("function");
          expect(report.intrinsic).toStrictEqual({
            type: "integer",
            format: "int32",
          });
          expect(report.extracted).toStrictEqual({ type: "string" });
          expect(report.diagnostics).toStrictEqual([]);
          expect(report.schemas).toStrictEqual({
            Order: {
              type: "object",
              properties: {
                id: { type: "string" },
                total: { type: "string", format: "decimal" },
                items: { type: "array", items: { type: "string" } },
              },
              required: ["id", "total", "items"],
            },
          });
        } finally {
          await rm(dir, { recursive: true, force: true });
        }
      }, 60_000);
    });
  },
);
