import { readdir, readFile } from "node:fs/promises";
import { join, relative, resolve } from "node:path";

const DIST = resolve("dist");

/** The not-found page is not indexed and describes nothing. */
const NONE = new Set(["404.html"]);

/** Pages outside the documentation tree. They declare the site and get no breadcrumb. */
const SITE_PAGES = new Set(["index.html", "search/index.html"]);

/** Pages that declare their own structured data instead of a tech article. */
const OWN_ARTICLE = new Map([
  ["faq/index.html", "FAQPage"],
  ["getting-started/quick-start/index.html", "HowTo"],
]);

/** Everything a page may be described as, besides its breadcrumb. */
const ARTICLE_TYPES = ["TechArticle", "FAQPage", "HowTo"];
const SCRIPT = /<script type="application\/ld\+json">([^<]*)<\/script>/g;

const failures = [];

async function htmlPages(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const pages = [];
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      pages.push(...(await htmlPages(path)));
    } else if (entry.name.endsWith(".html")) {
      pages.push(relative(DIST, path));
    }
  }
  return pages.sort();
}

function typesOf(html, page) {
  const types = [];
  for (const match of html.matchAll(SCRIPT)) {
    let document;
    try {
      document = JSON.parse(match[1]);
    } catch (error) {
      failures.push(`${page}: structured data is not JSON (${error.message})`);
      continue;
    }
    for (const node of document["@graph"] ?? [document]) {
      types.push(node?.["@type"]);
    }
  }
  return types;
}

const count = (types, type) =>
  types.filter((candidate) => candidate === type).length;

const pages = await htmlPages(DIST);
let documented = 0;

for (const page of pages) {
  const types = typesOf(await readFile(resolve(DIST, page), "utf-8"), page);
  if (NONE.has(page)) {
    if (types.length > 0) {
      failures.push(`${page}: carries structured data (${types.join(", ")})`);
    }
    continue;
  }
  if (SITE_PAGES.has(page)) {
    if (count(types, "WebSite") !== 1) {
      failures.push(
        `${page}: expected the site, found ${types.join(", ") || "none"}`,
      );
    }
    continue;
  }
  const expected = OWN_ARTICLE.get(page) ?? "TechArticle";
  const articles = types.filter((type) => ARTICLE_TYPES.includes(type));
  if (count(articles, expected) !== 1) {
    failures.push(
      `${page}: expected one ${expected}, found ${articles.join(", ") || "none"}`,
    );
  }
  documented += 1;
  if (count(types, "BreadcrumbList") !== 1) {
    failures.push(
      `${page}: expected one BreadcrumbList, found ${count(types, "BreadcrumbList")}`,
    );
  }
  for (const type of articles) {
    if (type !== "TechArticle" && type !== expected) {
      failures.push(`${page}: ${type} beside ${expected}`);
    }
  }
}

if (failures.length > 0) {
  console.error(
    `Structured data of the built pages is wrong (${failures.length}):`,
  );
  for (const failure of failures) {
    console.error(`  ${failure}`);
  }
  process.exit(1);
}

console.log(
  `structured data: ${documented} documentation pages carry one breadcrumb and one article type; the landing page and the search declare the site, the 404 nothing`,
);
