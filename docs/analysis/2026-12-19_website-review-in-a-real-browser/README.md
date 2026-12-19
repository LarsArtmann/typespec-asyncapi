# Website review in a real browser (2026-12-19)

A point-in-time record. The website changes of 2026-12-18 (page Markdown, the feedback prompt, structured data, package-manager tabs) shipped without being seen: no test renders a page for a human, and the Lighthouse job only scores. This is the first review that looked at the built site through the local browsers.

## How it was done

- Build of the commit this record lands in, served with `pnpm run preview`, captured with `pnpm run review:shots` (`website/scripts/review-screenshots.mjs`) inside the dev shell: chromium at 1440, 768 and 390 pixels wide, one image per section of the landing page, the page actions and the feedback prompt of two guide pages, and two social cards.
- Every image was opened and read. Findings were fixed in the same commit and the images below show the result.
- What this review cannot see: chromium without a real device (overlay scrollbars, no touch), nothing in firefox or webkit (the browser tests of `website/tests/e2e` run there), no colour perception check beyond the contrast tools already in the gate.

## Findings

| # | What was seen | Where | What was done |
| - | ------------- | ----- | ------------- |
| 1 | The hero badge read `v1.5.0 on npm` while npm served 1.4.1: 1.5.0 was staged and waited for its approval. The footer and the landing page's `softwareVersion` said the same. | Hero, footer, JSON-LD | `sync-stats.mjs` now reads the version the npm registry serves as `latest` (`publishedVersion`, 5 s timeout) into `stats.npmVersion`; the three places read it and show nothing when the registry does not answer. |
| 2 | The hero's code panes cut long lines at the right edge (tablets and phones), and on a tablet the two panes stood side by side at 313 pixels each. | Hero | Long lines wrap (`whitespace-pre-wrap`), and the panes stack below 1024 pixels. |
| 3 | The caption under the panes said "the file on the left" where the panes are stacked. | Hero | "that file". |
| 4 | The social card of the mixing guide lost its last description line: a two-line title above a four-line description does not fit the card, and the library clips. | `og/guides/mixing-with-openapi.png` | `cardDescription` cuts the description at a word boundary so title and description take at most five lines. |
| 5 | Checked and found correct: the page actions row beside the title, the feedback prompt, the comparison table (cards on a phone), the package-manager tabs (the list scrolls at 390), the code frames of the guides (they scroll), the playground (scroll sync, hidden scrollbars). | Guides, landing page | Nothing. |

No gate would have caught 1, 2 or 4: each is a rendering the checks do not measure. The screenshot command exists so the next review is one command away.

## Images

| Image | Shows |
| ----- | ----- |
| [home-1440-section-0](images/home-1440-section-0.webp) | The hero on a desktop: badge `v1.4.1 on npm`, wrapped `@protocol` line |
| [home-768-section-0](images/home-768-section-0.webp) | The hero on a tablet: the panes stacked, no line cut |
| [home-390-section-0](images/home-390-section-0.webp) | The hero on a phone |
| [home-1440-section-1](images/home-1440-section-1.webp) | The playground on a desktop |
| [home-390-section-1](images/home-390-section-1.webp) | The playground on a phone |
| [home-390-section-4](images/home-390-section-4.webp) | The comparison table as cards on a phone |
| [guides-schemas-1440-top](images/guides-schemas-1440-top.webp) | A guide page: the title with "View as Markdown" and "Copy as Markdown" |
| [guides-schemas-feedback](images/guides-schemas-feedback.webp) | The feedback prompt |
| [guides-mixing-with-openapi-390-top](images/guides-mixing-with-openapi-390-top.webp) | A guide page on a phone |
| [og-guides-mixing-with-openapi](images/og-guides-mixing-with-openapi.webp) | The social card of the mixing guide, description cut to fit |
| [og-home](images/og-home.webp) | The social card of the landing page |
