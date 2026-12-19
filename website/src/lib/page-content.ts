/**
 * Finds the rendered Markdown of a documentation page and tells whether a
 * reader would see anything there.
 *
 * Starlight renders the Markdown of a page into one `div.sl-markdown-content`.
 * A build that renders a page from an empty section still writes a valid
 * HTML file with headings in the table of contents, so only the inside of
 * that container says whether the page carries its text. The check does not
 * depend on section headings: text and media count, nothing else does.
 */

const containerClass = "sl-markdown-content";

/** The index just past the `>` that closes the tag opening at `start`. */
function endOfTag(html: string, start: number): number {
  let quote = "";
  for (let index = start; index < html.length; index += 1) {
    const char = html[index];
    if (quote) {
      if (char === quote) {
        quote = "";
      }
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
    } else if (char === ">") {
      return index + 1;
    }
  }
  return html.length;
}

/** Everything between the opening and the closing tag of the container. */
export function markdownContent(html: string): string | null {
  for (let from = html.indexOf(containerClass); from !== -1;) {
    const opening = html.lastIndexOf("<div", from);
    const found = opening !== -1 && opening === html.lastIndexOf("<", from);
    if (found) {
      return insideOf(html, opening);
    }
    from = html.indexOf(containerClass, from + containerClass.length);
  }
  return null;
}

function insideOf(html: string, opening: number): string {
  const tagEnd = endOfTag(html, opening);
  if (html.slice(opening, tagEnd).endsWith("/>")) {
    return "";
  }
  const tokens = /<div\b|<\/div>/gu;
  tokens.lastIndex = tagEnd;
  let depth = 1;
  for (let match = tokens.exec(html); match; match = tokens.exec(html)) {
    if (match[0] === "</div>") {
      depth -= 1;
      if (depth === 0) {
        return html.slice(tagEnd, match.index);
      }
      continue;
    }
    const innerEnd = endOfTag(html, match.index);
    if (!html.slice(match.index, innerEnd).endsWith("/>")) {
      depth += 1;
    }
    tokens.lastIndex = innerEnd;
  }
  return html.slice(tagEnd);
}

const mediaTag =
  /<(?:img|svg|video|audio|iframe|hr|canvas|embed|object|picture)\b/iu;

/** True when the inside of the container carries text or media. */
export function hasRenderedContent(innerHTML: string): boolean {
  let text = "";
  for (let index = 0; index < innerHTML.length;) {
    const opening = innerHTML.indexOf("<", index);
    if (opening === -1) {
      text += innerHTML.slice(index);
      break;
    }
    text += innerHTML.slice(index, opening);
    if (innerHTML.startsWith("<!--", opening)) {
      const end = innerHTML.indexOf("-->", opening);
      index = end === -1 ? innerHTML.length : end + "-->".length;
      continue;
    }
    index = endOfTag(innerHTML, opening);
  }
  if (text.trim().length > 0) {
    return true;
  }
  return mediaTag.test(innerHTML);
}
