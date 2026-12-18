/**
 * Finds the Markdown of one documentation page inside `llms-full.txt`.
 *
 * The LLM plugin writes every documentation page into that one file, each
 * page under its own level-one heading. A reader who wants the Markdown of
 * the page in front of them gets exactly that section, so the copy and the
 * LLM files can never disagree.
 */

/** One page of `llms-full.txt`: its title and everything up to the next page. */
export interface PageSection {
  /** The titles of the level-two headings, in order. */
  headings: string[];
  /** The section without its heading line. */
  markdown: string;
  title: string;
}

/** What a built page says about itself. */
export interface PageFacts {
  /** The visible texts of the page's level-two headings, in order. */
  headings: string[];
  title: string;
}

const LEVEL_ONE = /^# (?!#)/u;
const LEVEL_TWO = /^## (?!#)/u;

/** A heading as it is compared: entities decoded, whitespace collapsed. */
export function headingText(text: string): string {
  return decodeEntities(text).replaceAll(/\s+/gu, " ").trim();
}

/** Replaces the five entities an HTML title or heading can carry. */
export function decodeEntities(text: string): string {
  return text
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'");
}

/** Splits `llms-full.txt` into one section per level-one heading. */
export function splitPageMarkdown(full: string): PageSection[] {
  const sections: PageSection[] = [];
  let lines: string[] = [];
  for (const line of full.split("\n")) {
    if (LEVEL_ONE.test(line)) {
      if (lines.length > 0) {
        sections.push(sectionOf(lines));
      }
      lines = [line];
    } else {
      lines.push(line);
    }
  }
  if (lines.length > 0) {
    sections.push(sectionOf(lines));
  }
  return sections;
}

function sectionOf(lines: string[]): PageSection {
  const title = (lines[0] ?? "").replace(LEVEL_ONE, "");
  const body = lines.slice(1);
  return {
    headings: body
      .filter((line) => LEVEL_TWO.test(line))
      .map((line) => headingText(line.replace(LEVEL_TWO, ""))),
    markdown: `${body.join("\n").trim()}\n`,
    title: headingText(title),
  };
}

/**
 * The section that belongs to a page.
 *
 * A title that only one section carries is enough. Two pages can share a
 * title (two "Decorators" pages do); then the page whose level-two headings
 * a section carries wins. `undefined` when no section carries the title or
 * no section wins.
 */
export function sectionFor(
  sections: PageSection[],
  page: PageFacts,
): PageSection | undefined {
  const byTitle = sections.filter(
    (section) => section.title === headingText(page.title),
  );
  if (byTitle.length === 1) {
    return byTitle[0];
  }
  const wanted = new Set(page.headings.map(headingText));
  const scored = byTitle
    .map((section) => ({
      score: section.headings.filter((heading) => wanted.has(heading)).length,
      section,
    }))
    .toSorted((first, second) => second.score - first.score);
  const best = scored[0];
  if (best === undefined || best.score === 0) {
    return undefined;
  }
  return scored[1]?.score === best.score ? undefined : best.section;
}

/**
 * Whether a built page shows the section that was taken as its Markdown.
 *
 * A section with level-two headings and a page that shows none of them do
 * not belong together: the page rendered no content (2026-12-18: a `slot`
 * was lost in a component override and every check but this one stayed
 * green on 21 empty pages).
 */
export function showsItsMarkdown(
  section: PageSection,
  renderedHeadings: string[],
): boolean {
  const shown = new Set(renderedHeadings.map(headingText));
  return (
    section.headings.length === 0 ||
    section.headings.some((heading) => shown.has(heading))
  );
}

/**
 * The documentation slug behind a built HTML file, for pages that have one.
 *
 * `getting-started/installation/index.html` is the page
 * `getting-started/installation`. The landing page, the search page and the
 * 404 have no page Markdown.
 */
export function pageSlugOf(htmlFile: string): string | undefined {
  if (!htmlFile.endsWith("/index.html") || htmlFile === "search/index.html") {
    return undefined;
  }
  return htmlFile.slice(0, -"/index.html".length) || undefined;
}
