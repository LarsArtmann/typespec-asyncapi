/**
 * Compiles every TypeSpec code block of the documentation as printed.
 *
 * A reader copies a block from the website docs or the README into a project
 * and compiles it. A block that does not compile is a defect no other test
 * sees: a missing comma in a value literal, a definition decorator stacked
 * onto an operation, a model the page never defines.
 *
 * A block is a program on its own, or it continues the blocks above it on its
 * page. It is compiled alone first and, when that fails, after every earlier
 * block of the same file. A compile passes when the emitter writes a document
 * and reports no diagnostic at all, warnings included.
 *
 * A YAML block that opens with `asyncapi:` claims to be the output of the
 * TypeSpec block above it. It has to equal what the emitter writes for that
 * program, so a reader who compiles the example gets the document shown.
 */

import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { compileAsyncAPI } from "../utils/test-helpers.js";

const repoRoot = path.join(import.meta.dirname, "..", "..");
const documentationRoots = [
  path.join(repoRoot, "website", "src", "content", "docs"),
  path.join(repoRoot, "README.md"),
];

const openingFence = /^\s*```(\S*)\s*$/u;
const closingFence = /^\s*```\s*$/u;
const libraryImport = 'import "@lars-artmann/typespec-asyncapi";';
const libraryUsing = "using TypeSpec.AsyncAPI;";

interface FencedBlock {
  /** The lines between the two fences. */
  code: string;
  /** The word after the opening backticks, such as `typespec`. */
  language: string;
  /** Line of the document at which the code starts. */
  line: number;
}

function documentationFiles(root: string): string[] {
  if (statSync(root).isFile()) {
    return [root];
  }
  return readdirSync(root, { recursive: true, withFileTypes: true })
    .filter(
      (entry) =>
        entry.isFile() &&
        (entry.name.endsWith(".md") || entry.name.endsWith(".mdx")),
    )
    .map((entry) => path.join(entry.parentPath, entry.name))
    .toSorted();
}

function fencedBlocks(documentation: string): FencedBlock[] {
  const lines = documentation.split("\n");
  const blocks: FencedBlock[] = [];
  for (let index = 0; index < lines.length; index++) {
    const opening = openingFence.exec(lines[index] ?? "");
    if (!opening) {
      continue;
    }
    const closing = lines.findIndex(
      (line, position) => position > index && closingFence.test(line),
    );
    const end = closing === -1 ? lines.length : closing;
    blocks.push({
      code: lines.slice(index + 1, end).join("\n"),
      language: opening[1] ?? "",
      line: index + 2,
    });
    index = end;
  }
  return blocks;
}

const isProgram = (block: FencedBlock): boolean =>
  block.language === "typespec" || block.language === "tsp";
const isShownOutput = (block: FencedBlock): boolean =>
  block.language === "yaml" && block.code.startsWith("asyncapi:");

interface ShownOutput {
  code: string;
  line: number;
  program: FencedBlock;
}

/** Every YAML block that claims to be the output of the program above it. */
function shownOutputs(blocks: FencedBlock[]): ShownOutput[] {
  const outputs: ShownOutput[] = [];
  blocks.forEach((block, index) => {
    if (!isShownOutput(block)) {
      return;
    }
    const program = blocks.findLast(
      (earlier, position) => position < index && isProgram(earlier),
    );
    if (program) {
      outputs.push({ code: block.code, line: block.line, program });
    }
  });
  return outputs;
}

/**
 * Adds the two lines that open every program of the getting-started page.
 * They go after the imports a block brings along, because imports come first.
 */
function withLibrary(code: string): string {
  if (code.includes('"@lars-artmann/typespec-asyncapi"')) {
    return code;
  }
  const lines = code.split("\n");
  const lastImport = lines.findLastIndex((line) => /^\s*import\s/u.test(line));
  if (lastImport === -1) {
    return [libraryImport, libraryUsing, "", ...lines].join("\n");
  }
  lines.splice(lastImport + 1, 0, libraryImport, libraryUsing);
  return lines.join("\n");
}

/** Returns what is wrong with the program, or nothing when it is fine. */
async function defectsOf(code: string): Promise<string[]> {
  const { asyncApiDoc, diagnostics } = await compileAsyncAPI(code);
  const defects = diagnostics.map(
    (diagnostic) => `${diagnostic.code}: ${diagnostic.message}`,
  );
  if (asyncApiDoc === null && defects.length === 0) {
    defects.push("The emitter wrote no document.");
  }
  return defects;
}

const documents = documentationRoots.flatMap((root) =>
  documentationFiles(root)
    .map((file) => ({ blocks: fencedBlocks(readFileSync(file, "utf8")), file }))
    .filter((document) => document.blocks.some(isProgram)),
);

describe("the TypeSpec code blocks of the documentation", () => {
  it("are found", () => {
    expect(
      documents.map((document) => path.relative(repoRoot, document.file)),
    ).toStrictEqual(
      expect.arrayContaining([
        "README.md",
        path.join("website", "src", "content", "docs", "guides", "bindings.md"),
      ]),
    );
  });

  for (const document of documents) {
    const programs = document.blocks.filter(isProgram);
    describe(`${path.relative(repoRoot, document.file)}`, () => {
      programs.forEach((program, index) => {
        it(`compiles block ${index + 1}, which starts at line ${program.line}`, async () => {
          const alone = await defectsOf(withLibrary(program.code));
          if (alone.length === 0) {
            return;
          }
          const context = programs
            .slice(0, index)
            .map((earlier) => earlier.code);
          const inContext =
            context.length === 0
              ? alone
              : await defectsOf(
                  withLibrary([...context, program.code].join("\n\n")),
                );
          expect(
            inContext,
            `Alone: ${alone.join(" | ")}. After the blocks above it:`,
          ).toStrictEqual([]);
        });
      });

      for (const output of shownOutputs(document.blocks)) {
        it(`prints the output of the program at line ${output.program.line} as the emitter writes it`, async () => {
          const { allOutputFiles, diagnostics } = await compileAsyncAPI(
            withLibrary(output.program.code),
          );
          expect(
            diagnostics.map((diagnostic) => diagnostic.code),
          ).toStrictEqual([]);
          const written = [...allOutputFiles.values()].find((content) =>
            content.startsWith("asyncapi:"),
          );
          expect(
            output.code,
            `The YAML block at line ${output.line}`,
          ).toStrictEqual(written?.trimEnd());
        });
      }
    });
  }

  // These pages say in their text that their blocks form one program.
  for (const page of ["guides/reusable-components.md"]) {
    it(`compile the blocks of ${page} as one program, as the page says`, async () => {
      const document = documents.find((candidate) =>
        candidate.file.endsWith(path.join(...page.split("/"))),
      );
      const programs = document?.blocks.filter(isProgram) ?? [];
      expect(programs.length).toBeGreaterThan(1);
      const codes = programs.map((program) => program.code);
      const oneProgram = withLibrary(codes.join("\n\n"));
      await expect(defectsOf(oneProgram)).resolves.toStrictEqual([]);
    });
  }
});
