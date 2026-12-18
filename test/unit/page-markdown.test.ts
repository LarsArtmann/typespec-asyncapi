import {
  decodeEntities,
  pageSlugOf,
  type PageSection,
  sectionFor,
  showsItsMarkdown,
  splitPageMarkdown,
} from "../../website/src/lib/page-markdown.js";

const full = [
  "# Schema & Generation",
  "",
  "> Scalars, constraints, unions, generics.",
  "",
  "## Scalars",
  "",
  "Text with `code`.",
  "",
  "### Nested",
  "",
  "## Unions",
  "",
  "## Decorators",
  "",
  "# Decorators",
  "",
  "> The decorator guide.",
  "",
  "## Core messaging",
  "",
  "## Where to go next",
  "",
  "# Decorators",
  "",
  "> The decorator reference.",
  "",
  "## Decorators",
  "",
  "## Where to go next",
  "",
].join("\n");

const sections: PageSection[] = splitPageMarkdown(full);

describe("the Markdown of one documentation page", () => {
  it("is split out of the LLM file under each level-one heading", () => {
    expect(sections.map((section) => section.title)).toStrictEqual([
      "Schema & Generation",
      "Decorators",
      "Decorators",
    ]);
    expect(sections[0]?.headings).toStrictEqual([
      "Scalars",
      "Unions",
      "Decorators",
    ]);
    expect(sections[0]?.markdown).toBe(
      "> Scalars, constraints, unions, generics.\n\n## Scalars\n\nText with `code`.\n\n### Nested\n\n## Unions\n\n## Decorators\n",
    );
  });

  it("is found by a title only one page carries", () => {
    expect(
      sectionFor(sections, { title: "Schema & Generation", headings: [] })
        ?.markdown,
    ).toBe(sections[0]?.markdown);
    expect(
      sectionFor(sections, { title: "Missing", headings: [] }),
    ).toBeUndefined();
  });

  it("is found by the page's own headings when two pages share a title", () => {
    const guide = {
      title: "Decorators",
      headings: ["Core messaging", "Where to go next"],
    };
    const reference = {
      title: "Decorators",
      headings: ["Decorators", "Where to go next"],
    };
    expect(sectionFor(sections, guide)).toBe(sections[1]);
    expect(sectionFor(sections, reference)).toBe(sections[2]);
  });

  it("stays unfound when the shared title gives no winner", () => {
    const tied = { title: "Decorators", headings: ["Where to go next"] };
    const unrelated = { title: "Decorators", headings: ["Unrelated"] };
    expect(sectionFor(sections, tied)).toBeUndefined();
    expect(sectionFor(sections, unrelated)).toBeUndefined();
  });

  it("matches through the entities a built title carries", () => {
    expect(
      decodeEntities("a &amp; b &lt;c&gt; &quot;d&quot; &#39;e&#39;"),
    ).toBe(`a & b <c> "d" 'e'`);
    const titled = { title: "Schema &amp;  Generation", headings: [] };
    expect(sectionFor(sections, titled)).toBe(sections[0]);
  });

  it("is checked against what the page really shows", () => {
    const schema = sections[0] ?? { headings: [], markdown: "", title: "" };
    expect(showsItsMarkdown(schema, ["Scalars", "Unrelated"])).toBe(true);
    expect(showsItsMarkdown(schema, ["Unrelated"])).toBeFalsy();
    expect(showsItsMarkdown(schema, [])).toBeFalsy();
    const plain = { headings: [], markdown: "", title: "" };
    expect(showsItsMarkdown(plain, [])).toBe(true);
  });

  it("exists for documentation pages and for nothing else", () => {
    expect(pageSlugOf("getting-started/installation/index.html")).toBe(
      "getting-started/installation",
    );
    expect(pageSlugOf("guides/decorators/index.html")).toBe(
      "guides/decorators",
    );
    for (const other of [
      "index.html",
      "search/index.html",
      "404.html",
      "a/b.html",
    ]) {
      expect(pageSlugOf(other), `${other}`).toBeUndefined();
    }
  });
});
