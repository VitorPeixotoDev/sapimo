const ENTITY_MAP: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  mdash: "—",
  ndash: "–",
  hellip: "…",
};

export function htmlToText(html: string) {
  const withoutNoise = html
    .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
    .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<\/(p|div|li|h[1-6])>/gi, " ")
    .replace(/<[^>]+>/g, " ");

  return decodeEntities(withoutNoise)
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:!?])/g, "$1")
    .trim();
}

export function decodeEntities(text: string) {
  return text
    .replace(/&([a-z]+);/gi, (match, name: string) => ENTITY_MAP[name.toLowerCase()] ?? match)
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) =>
      String.fromCharCode(Number.parseInt(code, 16)),
    );
}

export function sliceFirstTag(html: string, tag: string) {
  const open = html.search(new RegExp(`<${tag}\\b`, "i"));
  if (open < 0) return null;

  const afterOpen = html.indexOf(">", open);
  if (afterOpen < 0) return null;

  const openPattern = new RegExp(`<${tag}\\b`, "gi");
  const closePattern = new RegExp(`</${tag}>`, "gi");
  let depth = 1;
  let cursor = afterOpen + 1;

  while (cursor < html.length) {
    openPattern.lastIndex = cursor;
    closePattern.lastIndex = cursor;
    const nextOpen = openPattern.exec(html);
    const nextClose = closePattern.exec(html);

    if (!nextClose) break;

    if (nextOpen && nextOpen.index < nextClose.index) {
      depth += 1;
      cursor = nextOpen.index + nextOpen[0].length;
      continue;
    }

    depth -= 1;
    if (depth === 0) {
      return html.slice(afterOpen + 1, nextClose.index);
    }
    cursor = nextClose.index + nextClose[0].length;
  }

  return null;
}

export function extractLanguageSection(html: string, headingId: string) {
  const start = html.search(new RegExp(`<h1[^>]*id="${headingId}"`, "i"));
  if (start < 0) return null;

  const fromHeading = html.slice(start);
  const nextHeading = fromHeading.slice(1).search(/<h1\b/i);
  return nextHeading >= 0 ? fromHeading.slice(0, nextHeading + 1) : fromHeading;
}
