import { heroAsyncAPI, heroTypeSpec } from "../../website/src/data/hero.js";
import {
  highlightTypeSpec,
  highlightYaml,
} from "../../website/src/lib/highlight.js";

const plainText = (html: string): string =>
  html
    .replaceAll(/<span class="[^"]*">/gu, "")
    .replaceAll("</span>", "")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&amp;", "&");

const onlySpanMarkup = /^(?:<span class="[^"]*">|<\/span>|[^<>])*$/u;
const rawAmpersand = /&(?!amp;|lt;|gt;)/u;

function expectFaithful(source: string, html: string): void {
  expect(plainText(html)).toBe(source);
  expect(html).toMatch(onlySpanMarkup);
}

describe("hero code highlighting", () => {
  it("preserves the YAML document exactly", () => {
    expect(plainText(highlightYaml(heroAsyncAPI))).toBe(heroAsyncAPI);
  });

  it("preserves the TypeSpec source exactly", () => {
    expect(plainText(highlightTypeSpec(heroTypeSpec))).toBe(heroTypeSpec);
  });

  it("colours keys and values without leaving raw markup", () => {
    const html = highlightYaml(heroAsyncAPI);
    expect(html).toContain('<span class="text-accent">');
    expect(html).toContain('<span class="text-amber">');
    expect(html).not.toMatch(/<\/?(?:div|code|pre)/u);
  });

  it("escapes angle brackets so a fixture can never inject markup", () => {
    const html = highlightTypeSpec("model A { x: string; } // <script>");
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });
});

describe("hero code highlighting on adversarial fixtures", () => {
  it("keeps a quoted key whole and a hash inside a quoted value out of a comment", () => {
    const source = `asyncapi: 3.1.0
"orders.placed": "a value # not a comment"
'single quoted': 'it''s #1'
title: "hash # inside"   # a real comment
`;
    const html = highlightYaml(source);
    expectFaithful(source, html);
    expect(html).toContain(
      '<span class="text-amber">"orders.placed"</span>: <span class="text-amber">"a value # not a comment"</span>',
    );
    expect(html).toContain(
      '<span class="text-amber">"hash # inside"</span>   # a real comment',
    );
  });

  it("preserves block scalars with their indicators and indentation", () => {
    const source = `description: |
  First line with "quotes" and 42.
    More indented line
  Last line
summary: >
  Folded line one
  Folded line two

next: after the blank line
`;
    const html = highlightYaml(source);
    expectFaithful(source, html);
    expect(html).toContain("</span>: |\n");
    expect(html).toContain("</span>: &gt;\n");
    expect(html).not.toContain("</span>: >");
  });

  it("escapes every ampersand so an anchor and entity-like text survive", () => {
    const source = `servers:
  production: &production
    protocol: kafka
  staging: *production
x-note: "R&D <100> &lt;literal&gt;"
`;
    const html = highlightYaml(source);
    expectFaithful(source, html);
    expect(html).toContain("</span>: &amp;production");
    expect(html).toContain("</span>: *production");
    expect(html).toContain(
      '"R&amp;D &lt;100&gt; &amp;lt;literal&amp;gt;"</span>',
    );
    expect(html).not.toMatch(rawAmpersand);
  });

  it("keeps multi-byte characters intact next to and inside tokens", () => {
    const source = `title: "Größe → 日本語 😀"
description: ünïcödé"日本語"😀 café
emoji-first: 😀 "after an astral character"
'clé 日本': 説明
`;
    const html = highlightYaml(source);
    expectFaithful(source, html);
    expect(html).toContain(
      '<span class="text-amber">"Größe → 日本語 😀"</span>',
    );
    expect(html).toContain(
      'ünïcödé<span class="text-amber">"日本語"</span>😀 café',
    );
    expect(html).toContain(
      '😀 <span class="text-amber">"after an astral character"</span>',
    );
  });

  it("keeps a double slash inside a TypeSpec string and a real line comment", () => {
    const source = `@service(#{
  title: "Orders // not a comment",
  contact: #{ url: "https://example.com/docs#section" },
}) // a real comment
namespace Orders;
`;
    const html = highlightTypeSpec(source);
    expectFaithful(source, html);
    expect(html).toContain(
      '<span class="text-amber">"Orders // not a comment"</span>',
    );
    expect(html).toContain(
      '<span class="text-amber">"https://example.com/docs#section"</span>',
    );
    expect(html).toContain("}) // a real comment");
  });
});
