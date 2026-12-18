/**
 * Keeps the install commands of the documentation honest.
 *
 * A command that installs or runs a published package is shown as one tab per
 * package manager, so a reader using npm, yarn or bun does not have to
 * translate a pnpm command. A command that works on this repository stays a
 * plain block in pnpm, the only package manager the repository builds with.
 */

import { readFileSync } from "node:fs";
import path from "node:path";
import { documentationFiles, fencedBlocks } from "../utils/documentation.js";

const docsRoot = path.join(
  import.meta.dirname,
  "..",
  "..",
  "website",
  "src",
  "content",
  "docs",
);

/** Pages whose commands install or run a published package for a reader. */
const READER_PAGES = [
  path.join("getting-started", "installation.mdx"),
  path.join("getting-started", "quick-start.mdx"),
  path.join("getting-started", "migration.mdx"),
  path.join("guides", "mixing-with-openapi.mdx"),
  path.join("guides", "split-schemas.mdx"),
  path.join("reference", "import-cli.mdx"),
];

/** Pages whose commands work on this repository, which builds with pnpm only. */
const REPOSITORY_PAGES = ["contributing.md", "examples.md"];

const SHELL_LANGUAGES: ReadonlySet<string> = new Set(["sh", "bash", "shell"]);

/** A command that installs or runs a package through a package manager. */
const PACKAGE_COMMAND =
  /^(?:npm (?:i|install|exec)\b|npx |pnpm (?:add|dlx|exec)\b|yarn (?:add|dlx)\b|bunx |bun (?:add|x)\b)/u;

const COMPONENT = "<PackageManagers";
const IMPORT = 'import { PackageManagers } from "starlight-package-managers";';
const MANAGERS = 'pkgManagers={["npm", "pnpm", "yarn", "bun"]}';

const pages = documentationFiles(docsRoot).map((file) => ({
  file: path.relative(docsRoot, file),
  text: readFileSync(file, "utf8"),
}));

const occurrences = (text: string, part: string): number =>
  text.split(part).length - 1;

const page = (name: string): string => {
  const text = pages.find((candidate) => candidate.file === name)?.text;
  expect(text, `${name}`).toBeDefined();
  return text ?? "";
};

function shellBlocks(text: string): string[] {
  return fencedBlocks(text)
    .filter((block) => SHELL_LANGUAGES.has(block.language))
    .map((block) => block.code);
}

describe("the install commands of the documentation", () => {
  it("are tabs on every page that installs or runs a published package", () => {
    for (const name of READER_PAGES) {
      const text = page(name);
      expect(occurrences(text, IMPORT), `${name}`).toBe(1);
      expect(occurrences(text, COMPONENT), `${name}`).toBeGreaterThan(0);
    }
  });

  it("offer npm, pnpm, yarn and bun in every tab group", () => {
    for (const name of READER_PAGES) {
      const text = page(name);
      expect(occurrences(text, MANAGERS), `${name}`).toBe(
        occurrences(text, COMPONENT),
      );
    }
  });

  it("never stand as a plain block on a page a reader copies from", () => {
    const offenders = pages
      .filter((candidate) => !REPOSITORY_PAGES.includes(candidate.file))
      .flatMap((candidate) =>
        shellBlocks(candidate.text)
          .filter((code) => PACKAGE_COMMAND.test(code.trimStart()))
          .map((code) => `${candidate.file}: ${code.trim().split("\n")[0]}`),
      );

    expect(offenders).toStrictEqual([]);
  });

  it("stay pnpm on the pages about this repository", () => {
    const offenders = REPOSITORY_PAGES.flatMap((name) =>
      shellBlocks(page(name))
        .flatMap((code) => code.split("\n"))
        .filter((line) => PACKAGE_COMMAND.test(line.trimStart()))
        .filter((line) => !line.trimStart().startsWith("pnpm"))
        .map((line) => `${name}: ${line.trim()}`),
    );

    expect(offenders).toStrictEqual([]);
  });
});
