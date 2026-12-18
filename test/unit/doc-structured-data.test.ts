import {
  docPageFacts,
  docStructuredData,
  type DocPageFacts,
  type DocPageRoute,
} from "../../website/src/lib/structured-data.js";

const site = {
  siteUrl: "https://typespec-asyncapi.lars.software",
  author: { name: "LarsArtmann", url: "https://larsartmann.com/" },
};

function page(overrides: Partial<DocPageFacts> = {}): DocPageFacts {
  return {
    slug: "guides/schemas",
    title: "Schema Generation",
    description: "How models become JSON Schema.",
    lang: "en",
    siteUrl: site.siteUrl,
    imageUrl: `${site.siteUrl}/og/guides/schemas.png`,
    lastModified: "2026-12-18",
    hasOwnSchema: false,
    author: site.author,
    ...overrides,
  };
}

describe("structured data of a documentation page", () => {
  it("describes a guide page as a tech article with a breadcrumb from the home page", () => {
    const data = docStructuredData(page());

    expect(data).toStrictEqual({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "TechArticle",
          "@id":
            "https://typespec-asyncapi.lars.software/guides/schemas/#article",
          headline: "Schema Generation",
          description: "How models become JSON Schema.",
          url: "https://typespec-asyncapi.lars.software/guides/schemas/",
          mainEntityOfPage:
            "https://typespec-asyncapi.lars.software/guides/schemas/",
          inLanguage: "en",
          image:
            "https://typespec-asyncapi.lars.software/og/guides/schemas.png",
          dateModified: "2026-12-18",
          author: {
            "@type": "Person",
            name: "LarsArtmann",
            url: "https://larsartmann.com/",
          },
          publisher: {
            "@type": "Person",
            name: "LarsArtmann",
            url: "https://larsartmann.com/",
          },
          about: {
            "@id": "https://typespec-asyncapi.lars.software/#software",
          },
          isPartOf: {
            "@id": "https://typespec-asyncapi.lars.software/#website",
          },
        },
        {
          "@type": "BreadcrumbList",
          "@id":
            "https://typespec-asyncapi.lars.software/guides/schemas/#breadcrumb",
          itemListElement: [
            {
              "@type": "ListItem",
              position: 1,
              name: "Home",
              item: "https://typespec-asyncapi.lars.software/",
            },
            { "@type": "ListItem", position: 2, name: "Schema Generation" },
          ],
        },
      ],
    });
  });

  it("gives a page that carries its own structured data only the breadcrumb", () => {
    const data = docStructuredData(page({ hasOwnSchema: true }));

    expect(data?.["@graph"].map((node) => node["@type"])).toStrictEqual([
      "BreadcrumbList",
    ]);
  });

  it("omits a description, an image and a date the page does not have", () => {
    const data = docStructuredData(
      page({
        description: undefined,
        imageUrl: undefined,
        lastModified: undefined,
      }),
    );
    const article = data?.["@graph"][0];

    expect(article).not.toHaveProperty("description");
    expect(article).not.toHaveProperty("image");
    expect(article).not.toHaveProperty("dateModified");
  });

  it("describes no page for the not-found page", () => {
    expect(docStructuredData(page({ slug: "404" }))).toBeUndefined();
  });

  it("ends the site address and the page address with one slash", () => {
    const data = docStructuredData(page({ siteUrl: "https://example.com/" }));

    expect(data?.["@graph"][0]).toMatchObject({
      url: "https://example.com/guides/schemas/",
    });
    expect(data?.["@graph"][1]).toMatchObject({
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Home",
          item: "https://example.com/",
        },
        { "@type": "ListItem", position: 2, name: "Schema Generation" },
      ],
    });
  });
});

describe("reading a page for its structured data", () => {
  const route: DocPageRoute = {
    id: "getting-started/quick-start",
    lang: "en",
    lastUpdated: new Date("2026-12-18T23:30:00.000Z"),
    entry: {
      data: {
        title: "Quick Start",
        description: "Define a channel and an operation.",
      },
    },
    head: [
      {
        tag: "meta",
        attrs: {
          property: "og:image",
          content: "https://example.com/og/a.png",
        },
      },
      { tag: "meta", attrs: { property: "og:image:width", content: "1200" } },
      { tag: "script", attrs: { type: "application/ld+json" }, content: "{}" },
    ],
  };

  it("takes the title, the description, the image and the date from the page", () => {
    expect(docPageFacts(route, site)).toStrictEqual({
      slug: "getting-started/quick-start",
      title: "Quick Start",
      description: "Define a channel and an operation.",
      lang: "en",
      siteUrl: site.siteUrl,
      imageUrl: "https://example.com/og/a.png",
      lastModified: "2026-12-18",
      hasOwnSchema: true,
      author: site.author,
    });
  });

  it("falls back to the page name and no image and no date", () => {
    const facts = docPageFacts(
      { ...route, entry: { data: {} }, head: [], lastUpdated: undefined },
      site,
    );

    expect(facts.title).toBe("getting-started/quick-start");
    expect(facts.imageUrl).toBeUndefined();
    expect(facts.lastModified).toBeUndefined();
    expect(facts.hasOwnSchema).toBeFalsy();
  });

  it("does not take a plain script for structured data", () => {
    const facts = docPageFacts(
      { ...route, head: [{ tag: "script", attrs: { type: "module" } }] },
      site,
    );

    expect(facts.hasOwnSchema).toBeFalsy();
  });
});
