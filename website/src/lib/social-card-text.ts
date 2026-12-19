/**
 * Keeps the text of a social card inside the card.
 *
 * `astro-og-canvas` draws a title and a description at fixed sizes on a
 * 1200 x 630 image and clips what does not fit: a two-line title above a
 * four-line description lost its last line on the card of the mixing guide
 * (reviewed on 2026-12-19). With 80 pixels of padding a title line holds
 * about 27 characters and a description line about 42, and five lines fit
 * in all. The description is therefore cut at a word boundary.
 */

const titleCharactersPerLine = 27;
const descriptionCharactersPerLine = 42;
const linesThatFit = 5;

export function cardDescription(title: string, description?: string): string {
  if (!description) {
    return "";
  }
  const titleLines = Math.min(
    linesThatFit - 1,
    Math.max(1, Math.ceil(title.length / titleCharactersPerLine)),
  );
  const limit = (linesThatFit - titleLines) * descriptionCharactersPerLine;
  if (description.length <= limit) {
    return description;
  }
  const room = limit - 1;
  const lastSpace = description.lastIndexOf(" ", room);
  const cut = lastSpace > limit / 2 ? lastSpace : room;
  return `${description.slice(0, cut).trimEnd()}…`;
}
