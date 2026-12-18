/**
 * The address of a prefilled issue for one documentation page.
 *
 * The feedback prompt at the end of a page links to it, so a reader who
 * found something wrong or missing reports it where the maintainers read,
 * with the page already named in the issue.
 */

export interface FeedbackPage {
  /** The documentation slug of the page, such as `guides/schemas`. */
  slug: string;
  title: string;
}

export interface FeedbackLinks {
  /** The repository on GitHub, such as `https://github.com/owner/repo`. */
  github: string;
  /** The origin the documentation is served from. */
  siteUrl: string;
}

export function feedbackIssueUrl(
  page: FeedbackPage,
  links: FeedbackLinks,
): string {
  const pageUrl = `${links.siteUrl.replace(/\/+$/u, "")}/${page.slug}/`;
  const query = new URLSearchParams({
    body: [
      `Page: ${pageUrl}`,
      "",
      "What is wrong or missing on this page?",
      "",
      "(Prefilled by the feedback link of the page.)",
    ].join("\n"),
    labels: "documentation",
    title: `Docs: ${page.title}`,
  });
  return `${links.github.replace(/\/+$/u, "")}/issues/new?${query}`;
}
