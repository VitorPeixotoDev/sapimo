import { htmlToText } from "@/lib/lexicon/html";
import type { DalpSense } from "@/lib/lexicon/types";
import { lexiconHeaders } from "@/lib/lexicon/user-agent";

type DalpApiEntry = {
  word?: string;
  xml?: string;
};

export async function lookupDalp(word: string): Promise<DalpSense[]> {
  const url = `https://api.dicionario-aberto.net/word/${encodeURIComponent(word)}`;
  const response = await fetch(url, {
    headers: lexiconHeaders(),
    signal: AbortSignal.timeout(8000),
  });

  if (response.status === 404) return [];
  if (!response.ok) {
    throw new Error(`DALP indisponível (${response.status}).`);
  }

  const payload = (await response.json()) as DalpApiEntry[] | DalpApiEntry;
  const entries = Array.isArray(payload) ? payload : [payload];

  return entries
    .map((entry) => parseDalpXml(entry.xml ?? ""))
    .filter((sense) => sense.definitions.length > 0);
}

function parseDalpXml(xml: string): DalpSense {
  const grammar = firstTag(xml, "gramGrp");
  const etymology = firstTag(xml, "etym");
  const definitionBlocks = [...xml.matchAll(/<def>([\s\S]*?)<\/def>/g)].flatMap((match) =>
    match[1]
      .split("\n")
      .map((line) => cleanDalpText(line))
      .filter(Boolean),
  );

  return {
    grammar: grammar ? cleanDalpText(grammar) : undefined,
    definitions: unique(definitionBlocks).slice(0, 12),
    etymology: etymology ? cleanDalpText(etymology) : undefined,
  };
}

function firstTag(xml: string, tag: string) {
  return xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`))?.[1];
}

function cleanDalpText(value: string) {
  return htmlToText(
    value
      .replace(/\[\[([^\]|:]+)(?::[^\]]*)?\]\]/g, "$1")
      .replace(/_([^_]+)_/g, "$1"),
  );
}

function unique(values: string[]) {
  return [...new Set(values)];
}
