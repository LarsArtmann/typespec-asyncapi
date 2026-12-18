/**
 * Structured data of a documentation page in the JSON-LD shape that search
 * engines read: a `TechArticle` for the page and a `BreadcrumbList` from the
 * home page to it. The landing page declares the site, the software and the
 * author; these nodes refer to them by id.
 */

/** The not-found page. It is not indexed and describes nothing. */
const NOT_FOUND = "404";

/** The part of Starlight's route data that the structured data reads. */
export interface DocPageRoute {
  /** The page in the docs tree, such as `guides/schemas`. */
  readonly id: string;
  /** The language tag of the page, such as `en`. */
  readonly lang: string;
  /** When Starlight last found the page changed in git. */
  readonly lastUpdated: Date | undefined;
  readonly entry: {
    readonly data: {
      readonly title?: string;
      readonly description?: string;
    };
  };
  /** The tags Starlight renders into the head of the page. */
  readonly head: readonly {
    readonly tag: string;
    readonly attrs?: Record<string, string | boolean | undefined>;
    readonly content?: string;
  }[];
}

/** The part of the site the structured data names. */
export interface DocSite {
  /** The origin of the site, without a trailing slash. */
  readonly siteUrl: string;
  readonly author: { readonly name: string; readonly url: string };
}

/** A documentation page, as its structured data needs it. */
export interface DocPageFacts {
  readonly slug: string;
  readonly title: string;
  readonly description: string | undefined;
  /** The language tag of the page, such as `en`. */
  readonly lang: string;
  /** The origin of the site, without a trailing slash. */
  readonly siteUrl: string;
  /** The address of the social image of the page. */
  readonly imageUrl: string | undefined;
  /** The day the page last changed, as `YYYY-MM-DD`. */
  readonly lastModified: string | undefined;
  /** The page carries its own structured data, a how-to or a FAQ. */
  readonly hasOwnSchema: boolean;
  readonly author: { readonly name: string; readonly url: string };
}

interface Person {
  readonly "@type": "Person";
  readonly name: string;
  readonly url: string;
}

interface TechArticle {
  readonly "@type": "TechArticle";
  readonly "@id": string;
  readonly headline: string;
  readonly description?: string;
  readonly url: string;
  readonly mainEntityOfPage: string;
  readonly inLanguage: string;
  readonly image?: string;
  readonly dateModified?: string;
  readonly author: Person;
  readonly publisher: Person;
  readonly about: { readonly "@id": string };
  readonly isPartOf: { readonly "@id": string };
}

interface BreadcrumbList {
  readonly "@type": "BreadcrumbList";
  readonly "@id": string;
  readonly itemListElement: readonly {
    readonly "@type": "ListItem";
    readonly position: number;
    readonly name: string;
    /** The address of the page. The last item is the page itself and has none. */
    readonly item?: string;
  }[];
}

export interface DocStructuredData {
  readonly "@context": "https://schema.org";
  readonly "@graph": readonly (TechArticle | BreadcrumbList)[];
}

/** Read what the structured data needs from a page of the documentation. */
export function docPageFacts(route: DocPageRoute, site: DocSite): DocPageFacts {
  const tags = route.head;
  const meta = (
    attribute: "property" | "name",
    value: string,
  ): string | undefined => {
    const tag = tags.find(
      (candidate) =>
        candidate.tag === "meta" && candidate.attrs?.[attribute] === value,
    );
    const content = tag?.attrs?.content ?? tag?.content;
    return typeof content === "string" ? content : undefined;
  };
  return {
    slug: route.id,
    title: route.entry.data.title ?? route.id,
    description: route.entry.data.description,
    lang: route.lang,
    siteUrl: site.siteUrl,
    imageUrl: meta("property", "og:image"),
    lastModified: route.lastUpdated?.toISOString().slice(0, 10),
    hasOwnSchema: tags.some(
      (tag) =>
        tag.tag === "script" && tag.attrs?.type === "application/ld+json",
    ),
    author: site.author,
  };
}

/**
 * The structured data of a documentation page, or `undefined` for the
 * not-found page. A page with its own structured data, such as a how-to or a
 * FAQ, keeps it and gets only the breadcrumb.
 */
export function docStructuredData(
  page: DocPageFacts,
): DocStructuredData | undefined {
  if (page.slug === NOT_FOUND) {
    return undefined;
  }
  const home = new URL(page.siteUrl).href;
  const url = new URL(`${page.slug}/`, home).href;
  return {
    "@context": "https://schema.org",
    "@graph": [
      ...(page.hasOwnSchema ? [] : [techArticle(page, url, home)]),
      {
        "@type": "BreadcrumbList",
        "@id": `${url}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: home },
          { "@type": "ListItem", position: 2, name: page.title },
        ],
      },
    ],
  };
}

function techArticle(
  page: DocPageFacts,
  url: string,
  home: string,
): TechArticle {
  const author: Person = {
    "@type": "Person",
    name: page.author.name,
    url: page.author.url,
  };
  return {
    "@type": "TechArticle",
    "@id": `${url}#article`,
    headline: page.title,
    ...(page.description === undefined
      ? {}
      : { description: page.description }),
    url,
    mainEntityOfPage: url,
    inLanguage: page.lang,
    ...(page.imageUrl === undefined ? {} : { image: page.imageUrl }),
    ...(page.lastModified === undefined
      ? {}
      : { dateModified: page.lastModified }),
    author,
    publisher: author,
    about: { "@id": `${home}#software` },
    isPartOf: { "@id": `${home}#website` },
  };
}
