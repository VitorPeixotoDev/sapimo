import {
  extractLanguageSection,
  htmlToText,
  sliceFirstTag,
} from "@/lib/lexicon/html";
import type { WiktionarySense } from "@/lib/lexicon/types";
import { lexiconHeaders } from "@/lib/lexicon/user-agent";

const POS_HEADINGS = new Set([
  "Substantivo",
  "Verbo",
  "Adjetivo",
  "Advérbio",
  "Pronome",
  "Artigo",
  "Preposição",
  "Conjunção",
  "Interjeição",
  "Numeral",
  "Contração",
  "Prefixo",
  "Sufixo",
  "Locução",
  "Forma_verbal",
]);

export async function lookupWiktionary(word: string): Promise<WiktionarySense[]> {
  const url = new URL("https://pt.wiktionary.org/w/api.php");
  url.searchParams.set("action", "parse");
  url.searchParams.set("page", word);
  url.searchParams.set("prop", "text");
  url.searchParams.set("format", "json");
  url.searchParams.set("formatversion", "2");
  url.searchParams.set("disableeditsection", "1");
  url.searchParams.set("redirects", "1");

  const response = await fetch(url, {
    headers: lexiconHeaders(),
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    throw new Error(`Wikcionário indisponível (${response.status}).`);
  }

  const payload = (await response.json()) as {
    error?: { info?: string };
    parse?: { text?: string };
  };

  if (payload.error) {
    if (/missing|invalid/i.test(payload.error.info ?? "")) return [];
    throw new Error(payload.error.info ?? "Wikcionário indisponível.");
  }

  const html = payload.parse?.text;
  if (!html) return [];

  const portuguese = extractLanguageSection(html, "Português");
  if (!portuguese) return [];

  return extractSenses(portuguese).slice(0, 6);
}

function extractSenses(sectionHtml: string): WiktionarySense[] {
  const headingPattern = /<h2[^>]*id="([^"]+)"[^>]*>/gi;
  const matches = [...sectionHtml.matchAll(headingPattern)];
  const senses: WiktionarySense[] = [];

  for (const [index, match] of matches.entries()) {
    const posId = match[1];
    if (!POS_HEADINGS.has(posId) || match.index === undefined) continue;

    const start = match.index;
    const end = matches[index + 1]?.index ?? sectionHtml.length;
    const chunk = sectionHtml.slice(start, end);
    const olInner = sliceFirstTag(chunk, "ol");
    if (!olInner) continue;

    const withoutNested = olInner.replace(/<(ol|ul|dl)\b[\s\S]*?<\/\1>/gi, " ");
    const definitions = [...withoutNested.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)]
      .map((item) => htmlToText(item[1]))
      .filter((text) => text.length > 1)
      .slice(0, 8);

    if (definitions.length === 0) continue;

    senses.push({
      pos: posId.replaceAll("_", " "),
      definitions,
    });
  }

  return senses;
}
