import { readdir, readFile } from "node:fs/promises";
import { join, relative, resolve } from "node:path";
import {
  hasRenderedContent,
  markdownContent,
} from "../src/lib/page-content.ts";

const DIST = resolve(process.argv[2] ?? "dist");

async function htmlPages(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const pages = [];
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      pages.push(...(await htmlPages(path)));
    } else if (entry.name.endsWith(".html")) {
      pages.push(path);
    }
  }
  return pages;
}

const failures = [];
let checked = 0;
for (const path of await htmlPages(DIST)) {
  const html = await readFile(path, "utf8");
  const content = markdownContent(html);
  if (content === null) {
    continue;
  }
  checked += 1;
  if (!hasRenderedContent(content)) {
    failures.push(relative(DIST, path));
  }
}

console.log(
  `page content: ${checked} pages carry rendered Markdown, ${failures.length} empty`,
);
if (failures.length > 0) {
  for (const failure of failures) {
    console.log(`  EMPTY ${failure}`);
  }
  console.log(
    "A page whose Markdown content is empty reached the output. Check the component that renders the page's slot.",
  );
  process.exit(1);
}
