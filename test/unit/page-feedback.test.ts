import { feedbackIssueUrl } from "../../website/src/lib/feedback.js";

const links = {
  github: "https://github.com/LarsArtmann/typespec-asyncapi/",
  siteUrl: "https://typespec-asyncapi.lars.software/",
};

describe("the feedback link of a documentation page", () => {
  it("opens a new issue titled after the page and naming the page address", () => {
    const url = feedbackIssueUrl(
      { slug: "guides/schemas", title: "Schema Generation" },
      links,
    );
    expect(
      url.startsWith(
        "https://github.com/LarsArtmann/typespec-asyncapi/issues/new?",
      ),
    ).toBe(true);
    const query = new URL(url).searchParams;
    expect(query.get("title")).toBe("Docs: Schema Generation");
    expect(query.get("labels")).toBe("documentation");
    expect(query.get("body")).toBe(
      [
        "Page: https://typespec-asyncapi.lars.software/guides/schemas/",
        "",
        "What is wrong or missing on this page?",
        "",
        "(Prefilled by the feedback link of the page.)",
      ].join("\n"),
    );
  });

  it("carries the special characters of a title once encoded", () => {
    const url = feedbackIssueUrl(
      { slug: "guides/decorators", title: "Decorators & bindings?" },
      links,
    );
    expect(url).toContain("title=Docs%3A+Decorators+%26+bindings%3F");
    expect(new URL(url).searchParams.get("title")).toBe(
      "Docs: Decorators & bindings?",
    );
  });
});
