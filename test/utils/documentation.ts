import { readdirSync, statSync } from "node:fs";
import path from "node:path";

const openingFence = /^\s*```(\S*)\s*$/u;
const closingFence = /^\s*```\s*$/u;

export interface FencedBlock {
  /** The lines between the two fences. */
  code: string;
  /** The word after the opening backticks, such as `typespec`. */
  language: string;
  /** Line of the document at which the code starts. */
  line: number;
}

/** Every Markdown file under `root`, or the file itself, sorted by path. */
export function documentationFiles(root: string): string[] {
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

/** The fenced code blocks of a Markdown document, in order. */
export function fencedBlocks(documentation: string): FencedBlock[] {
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
