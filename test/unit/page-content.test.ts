import {
  hasRenderedContent,
  markdownContent,
} from "../../website/src/lib/page-content.js";

const page = (inside: string) =>
  `<main><header><h1>Title</h1></header><div class="sl-markdown-content custom">${inside}</div><footer>f</footer></main>`;

describe("markdownContent", () => {
  it("reads everything inside the container, across nested elements", () => {
    const inside =
      '<p>Text with <code>a &gt; b</code>.</p><div class="frame" title="a > b"><div class="inner"><pre>code</pre></div></div><p>after</p>';

    expect(markdownContent(page(inside))).toBe(inside);
  });

  it("stops at the closing tag of the container, not at a later one", () => {
    const html = `${page("<p>one</p>")}<aside class="page-feedback"><div>later</div></aside>`;

    expect(markdownContent(html)).toBe("<p>one</p>");
  });

  it("ignores the class name when it is printed as text before the container", () => {
    const html = `<p>the class sl-markdown-content</p>${page("<p>real</p>")}`;

    expect(markdownContent(html)).toBe("<p>real</p>");
  });

  it("answers null for a page without the container and an empty string for a self-closing one", () => {
    expect(markdownContent("<main><h1>landing</h1></main>")).toBeNull();
    expect(
      markdownContent('<main><div class="sl-markdown-content" /></main>'),
    ).toBe("");
  });
});

describe("hasRenderedContent", () => {
  it("is true for text, with or without elements around it", () => {
    expect(hasRenderedContent("<p>Hello.</p>")).toBe(true);
    expect(hasRenderedContent("\n  bare text\n")).toBe(true);
  });

  it("is true for a page that shows media only", () => {
    expect(hasRenderedContent('<img src="a.png" alt=""><!-- c --><hr>')).toBe(
      true,
    );
  });

  it("is false for the output of a section that rendered nothing", () => {
    const emptyOverride =
      '<!----><div class="expressive-code"><div class="frame"><div class="header"></div><pre></pre></div></div>';

    expect(hasRenderedContent("")).toBeFalsy();
    expect(hasRenderedContent("\n  \n")).toBeFalsy();
    expect(hasRenderedContent("<!-- payload -->")).toBeFalsy();
    expect(hasRenderedContent(emptyOverride)).toBeFalsy();
  });
});
