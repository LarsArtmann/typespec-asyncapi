import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

const DIST = resolve("dist");

const FILES = ["llms.txt", "llms-full.txt", "llms-small.txt"];
const NOISE = "Section titled";

const failures = [];

for (const file of FILES) {
  let text = null;
  try {
    text = await readFile(resolve(DIST, file), "utf-8");
  } catch {
    failures.push(`${file}: missing`);
    continue;
  }
  const occurrences = text.split(NOISE).length - 1;
  if (occurrences === 0) continue;
  const lines = text.split("\n");
  const affected = lines.filter((line) => line.includes(NOISE)).length;
  const first = lines.findIndex((line) => line.includes(NOISE)) + 1;
  failures.push(
    `${file}: ${occurrences} occurrences on ${affected} lines, first at line ${first}`,
  );
}

if (failures.length > 0) {
  console.error(
    `Screen-reader heading anchors leaked into the LLM files (${failures.length}):`,
  );
  for (const failure of failures) {
    console.error(`  ${failure}`);
  }
  process.exit(1);
}

console.log(`llms: ${FILES.length} files exist and none contains "${NOISE}"`);
