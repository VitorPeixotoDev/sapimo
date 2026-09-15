import { lookupDalp } from "@/lib/lexicon/dalp";
import { normalizeLemma } from "@/lib/lexicon/normalize";
import type { LexiconResponse, LexiconSourceResult } from "@/lib/lexicon/types";
import { lookupWiktionary } from "@/lib/lexicon/wiktionary";
import { lookupWordnet } from "@/lib/lexicon/wordnet";

const cache = new Map<string, { expiresAt: number; value: LexiconResponse }>();
const CACHE_MS = 30 * 60 * 1000;

export async function lookupLexicon(word: string): Promise<LexiconResponse> {
  const query = normalizeLemma(word);
  const cached = cache.get(query);
  if (cached && cached.expiresAt > Date.now()) return cached.value;

  const [dalp, wiktionary, wordnet] = await Promise.all([
    settle(() => lookupDalp(query)),
    settle(() => lookupWiktionary(query)),
    settle(() => lookupWordnet(query)),
  ]);

  const value: LexiconResponse = { query, dalp, wiktionary, wordnet };
  cache.set(query, { expiresAt: Date.now() + CACHE_MS, value });
  return value;
}

async function settle<T>(fn: () => Promise<T>): Promise<LexiconSourceResult<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Falha ao consultar a fonte.",
    };
  }
}
