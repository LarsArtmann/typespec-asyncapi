import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import {
  decodeEntities,
  pageSlugOf,
  sectionFor,
  showsItsMarkdown,
  splitPageMarkdown,
} from "../src/lib/page-markdown.ts";

const DIST = "dist";
const OUTPUT = "_page-markdown";
const SITE_SUFFIX = " | ";

const TITLE_RE = /<title>([^<]*)<\/title>/u;
const HEADING_RE = /<h2\b[^>]*>([^<]*)<\/h2>/gu;

async function findHtmlFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await findHtmlFiles(full)));
    } else if (entry.name.endsWith(".html")) {
      files.push(full.replaceAll("\\", "/"));
    }
  }
  return files;
}

/** The visible texts of a page's level-two headings, the table of contents aside. */
function headingsOf(html) {
  return [...html.matchAll(HEADING_RE)]
    .map((match) => decodeEntities(match[1] ?? "").trim())
    .filter((heading) => heading !== "" && heading !== "On this page");
}

async function main() {
  const sections = splitPageMarkdown(
    await readFile(join(DIST, "llms-full.txt"), "utf8"),
  );
  const files = (await findHtmlFiles(DIST)).toSorted();
  const missing = [];
  let written = 0;

  for (const file of files) {
    const slug = pageSlugOf(file.slice(DIST.length + 1));
    if (slug === undefined) continue;
    const html = await readFile(file, "utf8");
    const titleMatch = html.match(TITLE_RE);
    if (!titleMatch) {
      missing.push(`${file}: the page has no <title>`);
      continue;
    }
    const titled = decodeEntities(titleMatch[1] ?? "");
    const title = titled.includes(SITE_SUFFIX)
      ? titled.slice(0, titled.lastIndexOf(SITE_SUFFIX))
      : titled;
    const headings = headingsOf(html);
    const section = sectionFor(sections, { title, headings });
    if (!section) {
      missing.push(`${file}: no section of llms-full.txt is titled "${title}"`);
      continue;
    }
    if (!showsItsMarkdown(section, headings)) {
      missing.push(
        `${file}: the page shows none of the headings of its Markdown (it rendered no content)`,
      );
      continue;
    }
    const target = join(DIST, OUTPUT, `${slug}.txt`);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, `# ${section.title}\n\n${section.markdown}`);
    written++;
  }

  if (missing.length > 0) {
    console.error("page markdown: these pages got no Markdown:");
    for (const problem of missing) console.error(`  - ${problem}`);
    process.exit(1);
  }
  console.log(
    `page markdown: ${written} documentation pages under ${OUTPUT}/, one text file each`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
