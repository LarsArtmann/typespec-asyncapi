/**
 * The Import CLI reference page must not drift from the command it documents.
 *
 * Locks the page's option rows to the real `--help` output, its warning codes
 * to the importer's diagnostics, and its quoted rejection messages to the
 * source (`<name>` in a quoted message stands for a template argument). It
 * locks its "What is imported" table to the field lists the importer reads,
 * and its worked example to the importer's actual output.
 */

import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { importAsyncAPI } from "../../src/importer/convert.js";
import { importerBin, runBin } from "./cli-test-utils.js";

// Line endings are normalized so the page reads the same on any checkout.
const page = readFileSync(
  fileURLToPath(
    new URL(
      "../../website/src/content/docs/reference/import-cli.mdx",
      import.meta.url,
    ),
  ),
  "utf8",
).replaceAll("\r\n", "\n");
const importerDir = fileURLToPath(
  new URL("../../src/importer/", import.meta.url),
);
const importerSource = readdirSync(importerDir)
  .filter((name) => name.endsWith(".ts"))
  .map((name) => readFileSync(importerDir + name, "utf8"))
  .join("\n");

function block(language: string): string {
  const fence = "`".repeat(3);
  const match = page.match(
    new RegExp(`^${fence}${language}\\n(?<code>[\\s\\S]*?)^${fence}`, "mu"),
  );
  if (!match?.groups) {
    throw new Error(`The page has no ${language} block.`);
  }
  return match.groups.code ?? "";
}

const overUser = (contentType: string) => ({
  payload: { $ref: "#/components/schemas/User" },
  contentType,
});

describe("import CLI reference page", () => {
  it("names the published command", () => {
    expect(
      importerBin.endsWith(join("dist", "src", "importer", "cli.js")),
    ).toBe(true);
    expect(page).toContain("## Usage");
    expect(page).toContain("## Options");
    expect(page).toContain("## Warnings");
    expect(page).toContain("## Rejected input");
  });

  it("documents exactly the options of the help text", () => {
    const help = runBin(importerBin, "--help");
    expect(help.status).toBe(0);
    const documented = [...page.matchAll(/^\| `(?<option>--[a-z-]+)/gmu)].map(
      (match) => match.groups?.option,
    );
    expect(documented.toSorted()).toStrictEqual(
      [...new Set(help.stdout.match(/--[a-z-]+/gu))].toSorted(),
    );
  });

  it("documents every warning code of the importer", () => {
    const union = importerSource.match(/code: (?<codes>"[^;]+);/u)?.groups
      ?.codes;
    const codes = [...new Set(union?.match(/[a-z-]+/gu))].toSorted();
    expect(codes.length).toBeGreaterThan(0);
    const documented = [
      ...page.matchAll(/^\| `(?<code>[a-z][a-z-]+)` +\|/gmu),
    ].map((match) => match.groups?.code);
    expect(documented.toSorted()).toStrictEqual(codes);
  });

  it("quotes only rejection messages that the importer emits", () => {
    const rejected = page.slice(
      page.indexOf("## Rejected input"),
      page.indexOf("## Exit status"),
    );
    const messages = [
      ...rejected.matchAll(/^\| .* \| `(?<message>.+)` +\|$/gmu),
    ].map((match) => match.groups?.message ?? "");
    expect(messages.length).toBeGreaterThan(10);
    for (const message of messages) {
      const pattern = message
        .replaceAll(/[.*+?^${}()|[\]\\]/gu, String.raw`\$&`)
        .replaceAll(/<([a-z]+)>/gu, String.raw`\$\{$1\}`);
      expect(importerSource).toMatch(new RegExp(pattern, "u"));
    }
  });

  it("lists only fields that the importer reads", () => {
    // Only keys named by a `doc.fields(value, pointer, [...])` list are read.
    // Every other key is reported as `unsupported-field`.
    const supported = new Set(
      [
        ...importerSource.matchAll(/\.fields\([^[]*?(?<list>\[[^\]]*\])/gu),
      ].flatMap((match) =>
        [...(match.groups?.list ?? "").matchAll(/"(?<field>[^"]+)"/gu)].map(
          (literal) => literal.groups?.field ?? "",
        ),
      ),
    );
    const start = page.indexOf("## What is imported");
    const rows = page
      .slice(start, page.indexOf("\n## ", start))
      .split("\n")
      .filter((line) => line.startsWith("| "))
      .slice(2);
    const documented = rows.flatMap((row) =>
      [...row.split("|")[1].matchAll(/`(?<field>[^`]+)`/gu)].map(
        (match) => match.groups?.field?.split(".").at(-1) ?? "",
      ),
    );
    expect(rows.length).toBeGreaterThan(5);
    expect(supported.size).toBeGreaterThan(20);
    expect(documented).toContain("pathname");
    expect(documented).toContain("variables");
    expect(documented).toContain("channel");
    expect(documented).toContain("payload");
    for (const field of documented) {
      expect(
        supported.has(field),
        `import-cli.mdx lists ${field} as imported, but no supported field list names it`,
      ).toBe(true);
    }
  });

  it("shows the exact output for its example input", async () => {
    const result = await importAsyncAPI(block("yaml"));
    expect(result.warnings).toStrictEqual([
      {
        code: "normalized-value",
        message:
          'Namespace "Account Notifications" is emitted as "Account_Notifications".',
        pointer: "/info/title",
      },
    ]);
    expect(result.source).toBe(block("typespec"));
    expect(result.source.match(/@channel\(/gu)).toHaveLength(2);
    expect(result.source).toContain(
      '@channel("accounts/registered", "registrations")',
    );
    expect(page).toContain(
      'warning normalized-value #/info/title: Namespace "Account Notifications" is emitted as "Account_Notifications".',
    );
    expect(page).not.toContain("Channel key becomes its address.");
  });

  it("documents how the channel key is kept", () => {
    expect(page).toContain("so `@channel` takes the address and the key");
    expect(page).toContain(
      "Channels that share an address stay separate channels when their keys differ.",
    );
    expect(page).not.toContain("Distinct channels with the same address");
    expect(page).not.toContain("channel identity");
  });

  it("documents how messages that share a payload schema are imported", async () => {
    const result = await importAsyncAPI(
      JSON.stringify({
        asyncapi: "3.1.0",
        info: { title: "Events", version: "1" },
        channels: {
          events: {
            address: "events",
            messages: {
              UserCreated: overUser("application/json"),
              UserDeleted: overUser("application/avro"),
            },
          },
        },
        operations: {
          sendCreated: {
            action: "send",
            channel: { $ref: "#/channels/events" },
            messages: [{ $ref: "#/channels/events/messages/UserCreated" }],
          },
          sendDeleted: {
            action: "send",
            channel: { $ref: "#/channels/events" },
            messages: [{ $ref: "#/channels/events/messages/UserDeleted" }],
          },
        },
        components: {
          schemas: {
            User: { type: "object", properties: { id: { type: "string" } } },
          },
        },
      }),
    );
    const model = [
      '@message(#{ contentType: "application/json" })',
      "model UserCreated extends User {}",
    ].join("\n");
    expect(result.source).toContain(model);
    expect(page).toContain(model);
    expect(page).toContain("that message is the model of the schema");
    expect(page).not.toContain("Multiple messages sharing one payload model");
    const limits = page.slice(page.indexOf("## Limits of the result"));
    expect(limits).toContain("composes the shared schema through `allOf`");
  });

  it("documents what a message over a payload that is not a model keeps", async () => {
    const result = await importAsyncAPI(
      JSON.stringify({
        asyncapi: "3.1.0",
        info: { title: "Events", version: "1" },
        channels: {
          events: {
            address: "events",
            messages: {
              Reading: {
                payload: { $ref: "#/components/schemas/Reading" },
                contentType: "application/json",
              },
            },
          },
        },
        operations: {
          publishReading: {
            action: "send",
            channel: { $ref: "#/channels/events" },
          },
        },
        components: { schemas: { Reading: { type: "string" } } },
      }),
    );
    expect(result.warnings.map((warning) => warning.pointer)).toStrictEqual([
      "/channels/events/messages/Reading/contentType",
    ]);
    expect(result.source).toContain("scalar Reading extends string;");
    expect(result.source).not.toContain("@message");
    const limits = page.slice(page.indexOf("## Limits of the result"));
    expect(limits).toContain(
      "A message whose payload is not a model, such as a string or a nullable schema, keeps its payload and nothing else",
    );
    expect(page).toContain(
      "Every field but `payload` of a message whose payload is not a model",
    );
  });
});
