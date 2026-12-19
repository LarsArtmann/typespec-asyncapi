# typespec-asyncapi website

The public documentation site for `typespec-asyncapi`, live at <https://typespec-asyncapi.lars.software>.

## Stack

- **Astro 7** with **Starlight** for documentation
- **Tailwind CSS v4** for the landing page
- **astro-og-canvas** for per-page Open Graph images
- **Firebase Hosting** (target `typespec-asyncapi` in the shared `lars-software` project)

## Commands

Run inside `nix develop .#default` (or with `nix shell nixpkgs#nodejs`):

```bash
pnpm install
pnpm run dev          # local dev server
pnpm run build        # sync stats → build → CSP patch → page Markdown
pnpm run typecheck    # astro check
pnpm run check        # typecheck + build + HTML validation + link check + CSP check
pnpm run preview      # serve the production build
pnpm run images:optimize  # re-encode og.png and list the weight of every public file
pnpm run check:headers  # response headers of the deployed site, against firebase.json
pnpm run test:e2e      # browser tests (chromium, firefox, webkit) against the preview of the built site
pnpm run review:shots  # screenshots of the built site at three widths, for a visual review (needs the preview)
```

`pnpm run build` runs `scripts/sync-stats.mjs` first. It reads the repository root (`package.json`, `lib/main.tsp`, `src/lib.ts`, `src/constants/`) and rewrites `src/data/stats.ts`, so version, decorator, protocol, binding, diagnostic, and example counts cannot drift from the source. `npmVersion` is the version the npm registry serves as `latest` while the build runs (`null` when the registry does not answer): the hero badge, the footer and the landing page's `softwareVersion` read it, so the site never names a version npm does not have. The social card of a page (`/og/<slug>.png`) is drawn from the title and the description of its frontmatter; a long description is cut at a word boundary (`cardDescription` in `src/lib/social-card-text.ts`) so that it fits the card. It ends with `scripts/fix-csp.mjs` and `scripts/write-page-markdown.mjs`: the latter splits `dist/llms-full.txt` at each level-one heading and writes `dist/_page-markdown/<slug>.txt` for every documentation page, the text behind the "View as Markdown" link and the "Copy as Markdown" button next to each page title. It fails the build when a page has no section, and when a page shows none of the level-two headings of the section it was matched to, which is how an override that rendered no page content was caught.

## What is checked

- `pnpm run typecheck` — Astro and TypeScript diagnostics, zero errors.
- `pnpm run check:html` — `html-validate` over every built page.
- `pnpm run check:content` — every page that carries rendered Markdown (`div.sl-markdown-content`) shows text or media. A page whose section rendered nothing fails the check, whatever its headings say.
- `pnpm run check:links` — every internal `href`/`src` resolves to a built file, and required artifacts (`llms.txt`, `sitemap-index.xml`, `404.html`, `security.txt`) exist.
- `pnpm run check:llms`: `llms.txt`, `llms-full.txt` and `llms-small.txt` exist and none contains `Section titled`, the screen-reader label of Starlight's heading anchors.
- `pnpm run check:ld` — every documentation page carries one `BreadcrumbList` and one article type: a `TechArticle`, or the `FAQPage` and `HowTo` that the FAQ and the quick start declare in their frontmatter. The landing page and the search declare the site, and the 404 page declares nothing.
- `pnpm run check:csp` — every built page carries a valid policy: directive names are well formed, scripts are hash-only (never `'unsafe-inline'`), `'unsafe-inline'` is confined to `style-src-attr`, and every inline `<style>`/`<script>` block is covered by a hash Astro emitted.
- The build itself, for the page Markdown: `scripts/write-page-markdown.mjs` fails when a documentation page has no section in `llms-full.txt` or shows none of the headings of that section, and `check:links` resolves every "View as Markdown" link against the written files.
- `pnpm run audit:a11y` — every built page against axe-core (WCAG 2.1 A and AA): 0 violations.
- `pnpm run check:headers [origin]` — eight URLs of the deployed site (default `https://typespec-asyncapi.lars.software`) return status 200 with exactly the headers `firebase.json` configures: the security headers and `max-age=0` on pages, one hour on text files, a year and `immutable` on the hashed `_astro/` script of the landing page. It reads the rules from `firebase.json`, so the two cannot drift. The deploy app runs it as its last step.
- `pnpm run test:e2e` (after a build): `tests/e2e` runs against the preview of `dist/` on chromium, firefox and webkit. The dev shell provides the three browser builds through `PLAYWRIGHT_BROWSERS_PATH`; outside it, install them with `pnpm exec playwright install chromium firefox webkit`. A missing browser build stops the run before the first test and names the path.
- CI runs the same `pnpm --filter typespec-asyncapi-website run check` step after the emitter gate, then the browser tests on the three engines.

## Content conventions

- `src/content/docs/` is Markdown. A page is MDX only when it needs an import: `faq.mdx` imports the generated `stats` and states the current release without a hand-maintained number, and six pages import `PackageManagers` from `starlight-package-managers` to show a command that installs or runs a published package as one tab per package manager (npm, pnpm, yarn, bun): `getting-started/installation`, `getting-started/quick-start`, `getting-started/migration`, `guides/mixing-with-openapi`, `guides/split-schemas`, `reference/import-cli`. Commands that work on this repository stay plain pnpm blocks. `test/unit/package-manager-tabs.test.ts` locks both lists; extend it when a page changes side.
- `/llms.txt`, `/llms-full.txt` and `/llms-small.txt` are generated by the `starlight-llms-txt` plugin configured in `astro.config.mjs`. Never add a filesystem route at those paths: it shadows the plugin's output and silently drops the MDX-aware text. `promote` sets the reading order, `exclude` filters `llms-small.txt` only, and `customSelectors` removes Starlight's heading anchor link (`.sl-anchor-link`), which would otherwise leave a `Section titled` link after every heading.
- The landing page hero shows one TypeSpec sample and the document it emits, both rendered from `src/data/hero.ts`. `test/unit/hero-fixture.test.ts` compiles `heroTypeSpec` with the real emitter and asserts that the output is byte-identical to `heroAsyncAPI`. To change the sample, edit `heroTypeSpec`, run that test, copy the diff it reports into `heroAsyncAPI`, and commit both in the same change. Never hand-edit `heroAsyncAPI`.
- `public/` carries no heavy asset. `pnpm run images:optimize` re-encodes `og.png` as a palette PNG and prints the weight of every public file; `test/unit/social-image-size.test.ts` fails when the social image exceeds 100 KB.

### Content Security Policy

Astro injects a `<meta http-equiv="content-security-policy">` per page (`security.csp` in `astro.config.mjs`); `scripts/fix-csp.mjs` then adds hashes for inline scripts and for style blocks that reach the page without one. Starlight highlights code with Expressive Code, which writes token colors to `style` attributes — CSP cannot hash or nonce attributes, so `'unsafe-inline'` is scoped to `style-src-attr` while `style-src` keeps element hashes. Astro warns that Shiki is "not compatible with CSP" and Starlight warns about the empty `i18n` collection on a single-language site; both are filtered by `astro-logger.mjs` (exact message prefixes only) and enforced instead by `check:csp`.

## Layout

```text
src/
  components/        landing page sections and shared UI
  content/docs/      Markdown documentation (Starlight collection)
  data/              landing page content + generated stats
  pages/             landing, search, OG images
  styles/            global landing CSS + Starlight overrides
public/
  js/                small progressive-enhancement scripts (theme, nav, copy, animation)
  .well-known/       security.txt
  manifest.json      web app manifest
scripts/
  sync-stats.mjs     repository → src/data/stats.ts
  check-links.mjs    internal reference checker
  check-live-headers.mjs  response headers of the live site against firebase.json
  fix-csp.mjs        adds hashes for inline scripts and for unhashed styles
  write-page-markdown.mjs  one Markdown file per documentation page, split from llms-full.txt
```

## Deploying

One command from anywhere in the repo:

```bash
nix run .#deploy-website
```

The flake app finds the repo root, builds this site, checks internal links, deploys `hosting:typespec-asyncapi` to the `lars-software` project, and checks the response headers of the deployed site as its last step. Useful overrides:

| Env var / arg                | Effect                                                           |
| ---------------------------- | ---------------------------------------------------------------- |
| `FIREBASE_TARGET=<target>`   | deploy a different Hosting target defined in `firebase.json`     |
| `FIREBASE_PROJECT=<project>` | deploy to another Firebase project                               |
| `LIVE_ORIGIN=<url>`          | check the headers of that origin after the deploy                |
| `SKIP_CHECK=1`               | skip the link check before and the header check after the deploy |
| `-- <flags>`                 | forwarded to `firebase deploy`                                   |

### After a deploy

1. The deploy command ends with `headers: 8 URLs of <origin> carry the configured headers`. A failing line names the URL and the header that differs.
2. `pnpm run audit:a11y` reports 0 axe violations on the built pages (it needs the local build, not the deployed site).
3. `https://typespec-asyncapi.lars.software/og.png` and one page image such as `/og/changelog.png` answer 200 and show the current text.
4. `gh run list --branch master --limit 6` shows the Lighthouse and Playwright runs of the pushed commit green.

Preview channels are a different command (the app does not create them): `firebase hosting:channel:deploy <channel> --project lars-software` after a build. `--only hosting:<name>` selects a Hosting _target_, not a preview channel.

Equivalent manual form, if you need it: `nix shell nixpkgs#nodejs -c pnpm run build` then `nix shell nixpkgs#nodejs nixpkgs#firebase-tools -c firebase deploy --only hosting:typespec-asyncapi --project lars-software`, run from `website/` (the Firebase CLI rejects the repo root — `firebase.json` lives here).

Firebase config lives in `firebase.json`; `trailingSlash: true` matches Astro's canonical URLs (every generated page URL ends in `/`), so internal navigation does not take a 301 hop.
