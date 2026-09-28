const MAX_SYNOPSIS_TEXT = 4_000;

export function sanitizeSynopsisHtml(raw: string) {
  const stripped = raw
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(
      /<\s*(script|style|iframe|object|embed|link|meta)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi,
      "",
    )
    .replace(/<\/?([a-z0-9]+)(?:\s[^>]*)?\/?>/gi, (match, tag: string) => {
      const name = tag.toLowerCase();
      const close = match.startsWith("</");
      if (name === "br") return "<br>";
      if (name === "b" || name === "strong") return close ? "</strong>" : "<strong>";
      if (name === "i" || name === "em") return close ? "</em>" : "<em>";
      if (name === "p") return close ? "</p>" : "<p>";
      return "";
    })
    .trim();

  const text = synopsisPlainText(stripped);
  if (!text) return "";
  if (text.length > MAX_SYNOPSIS_TEXT) return null;
  return stripped;
}

export function synopsisLines(html: string, limit = 5) {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .slice(0, limit);
}

export function synopsisPlainText(html: string) {
  return html
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<\/p>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}
