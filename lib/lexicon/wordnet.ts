import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { normalizeLemma } from "@/lib/lexicon/normalize";
import type { WordnetSynset } from "@/lib/lexicon/types";

const POS_LABEL: Record<string, string> = {
  n: "substantivo",
  v: "verbo",
  a: "adjetivo",
  s: "adjetivo",
  r: "advérbio",
};

const TAB_URL =
  "https://raw.githubusercontent.com/omwn/omw-data/main/wns/por/wn-data-por.tab";

type WordnetIndex = {
  lemmaToIds: Map<string, string[]>;
  synsets: Map<string, { pos: string; lemmas: string[] }>;
};

let indexPromise: Promise<WordnetIndex> | null = null;

export async function lookupWordnet(word: string): Promise<WordnetSynset[]> {
  const index = await loadWordnetIndex();
  const lemma = normalizeLemma(word);
  const synsetIds = index.lemmaToIds.get(lemma) ?? [];

  return synsetIds
    .map((id) => {
      const synset = index.synsets.get(id);
      if (!synset) return null;

      const synonyms = synset.lemmas.filter((item) => item !== lemma);
      if (synonyms.length === 0) return null;

      return {
        id,
        pos: POS_LABEL[synset.pos] ?? synset.pos,
        synonyms: synonyms.slice(0, 14),
      } satisfies WordnetSynset;
    })
    .filter((item): item is WordnetSynset => item !== null)
    .slice(0, 10);
}

async function loadWordnetIndex() {
  indexPromise ??= buildWordnetIndex();
  return indexPromise;
}

async function buildWordnetIndex(): Promise<WordnetIndex> {
  const text = await readWordnetTab();
  const lemmaToIds = new Map<string, string[]>();
  const synsets = new Map<string, { pos: string; lemmas: string[] }>();

  for (const line of text.split("\n")) {
    if (!line || line.startsWith("#")) continue;

    const [id, kind, lemmaRaw] = line.split("\t");
    if (kind !== "lemma" || !id || !lemmaRaw) continue;

    const lemma = normalizeLemma(lemmaRaw);
    if (!lemma) continue;

    const pos = id.split("-").at(-1) ?? "";
    const current = synsets.get(id) ?? { pos, lemmas: [] };
    if (!current.lemmas.includes(lemma)) current.lemmas.push(lemma);
    synsets.set(id, current);

    const ids = lemmaToIds.get(lemma) ?? [];
    if (!ids.includes(id)) ids.push(id);
    lemmaToIds.set(lemma, ids);
  }

  return { lemmaToIds, synsets };
}

async function readWordnetTab() {
  const localPath = join(process.cwd(), "data/wordnet/wn-data-por.tab");

  try {
    return await readFile(localPath, "utf8");
  } catch {
    const response = await fetch(TAB_URL, { signal: AbortSignal.timeout(20000) });
    if (!response.ok) {
      throw new Error("Não foi possível carregar o OpenWordnet-PT.");
    }
    return await response.text();
  }
}
