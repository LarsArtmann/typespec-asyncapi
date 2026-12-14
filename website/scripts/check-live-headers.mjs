import { readFile } from "node:fs/promises";

const DEFAULT_ORIGIN = "https://typespec-asyncapi.lars.software";
const PATHS = [
  "/",
  "/getting-started/quick-start/",
  "/reference/decorators/",
  "/404/",
  "/playground/engine.js",
  "/llms.txt",
  "/sitemap-index.xml",
];

function globToRegExp(pattern) {
  const alternatives = [];
  const withPlaceholders = pattern.replace(/@\(([^)]+)\)/g, (_, list) => {
    alternatives.push(list.split("|"));
    return `\u0000${alternatives.length - 1}\u0000`;
  });
  const body = withPlaceholders
    .replace(/[.+^${}()|[\]\\]/g, "\\$&")
    .replace(/\*\*\//g, "(?:.+/)?")
    .replace(/\*\*/g, "\u0001")
    .replace(/\*/g, "[^/]*")
    .replace(/\u0001/g, ".*")
    .replace(
      /\u0000(\d+)\u0000/g,
      (_, index) => `(?:${alternatives[Number(index)].join("|")})`,
    );
  return new RegExp(`^/?${body}$`);
}

function expectedHeaders(rules, path) {
  const expected = new Map();
  for (const rule of rules) {
    if (globToRegExp(rule.source).test(path)) {
      for (const header of rule.headers) {
        expected.set(header.key.toLowerCase(), header.value);
      }
    }
  }
  return expected;
}

async function hashedScriptOf(origin) {
  const html = await (await fetch(new URL("/", origin))).text();
  return html.match(/\/_astro\/[^"\s']+\.js/)?.[0];
}

async function problemsOf(origin, path, rules) {
  const response = await fetch(new URL(path, origin), {
    method: "HEAD",
    redirect: "manual",
  });
  const problems = [];
  if (response.status !== 200) {
    problems.push(`status ${response.status}`);
  }
  for (const [key, value] of expectedHeaders(rules, path)) {
    const actual = response.headers.get(key);
    if (actual !== value) {
      problems.push(`${key}: expected "${value}", got "${actual}"`);
    }
  }
  return problems;
}

async function main() {
  const origin = (process.argv[2] ?? DEFAULT_ORIGIN).replace(/\/$/, "");
  const firebase = JSON.parse(
    await readFile(new URL("../firebase.json", import.meta.url), "utf8"),
  );
  const rules = firebase.hosting.headers;
  const asset = await hashedScriptOf(origin);
  if (!asset) {
    console.error(`headers: no hashed script found on ${origin}/`);
    process.exit(1);
  }
  const paths = [...PATHS, asset];
  let failed = 0;
  for (const path of paths) {
    const problems = await problemsOf(origin, path, rules);
    if (problems.length === 0) {
      console.log(`ok    ${path}`);
      continue;
    }
    failed += 1;
    console.error(`FAIL  ${path}: ${problems.join("; ")}`);
  }
  if (failed > 0) {
    console.error(
      `headers: ${failed} of ${paths.length} URLs of ${origin} do not carry the configured headers`,
    );
    process.exit(1);
  }
  console.log(
    `headers: ${paths.length} URLs of ${origin} carry the configured headers`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
