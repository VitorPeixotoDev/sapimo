/// <reference lib="webworker" />

import Typo from "typo-js";
import type { SpellcheckRequest, SpellcheckResponse } from "./protocol";

let dictionary: Typo | null = null;
let loading: Promise<Typo> | null = null;

async function loadDictionary() {
  loading ??= (async () => {
    const origin = self.location.origin;
    const [aff, dic] = await Promise.all([
      fetch(new URL("/dictionaries/pt_BR/pt_BR.aff", origin)).then((res) => {
        if (!res.ok) throw new Error("Falha ao carregar o ficheiro Hunspell .aff.");
        return res.text();
      }),
      fetch(new URL("/dictionaries/pt_BR/pt_BR.dic", origin)).then((res) => {
        if (!res.ok) throw new Error("Falha ao carregar o ficheiro Hunspell .dic.");
        return res.text();
      }),
    ]);

    dictionary = new Typo("pt_BR", aff, dic);
    return dictionary;
  })();

  return loading;
}

function isCorrect(dict: Typo, word: string) {
  return dict.check(word) || dict.check(word.toLocaleLowerCase("pt-BR"));
}

self.addEventListener("message", async (event: MessageEvent<SpellcheckRequest>) => {
  const request = event.data;

  try {
    const dict = await loadDictionary();

    if (request.type === "check") {
      const misspelled = request.words.filter((word) => !isCorrect(dict, word));
      post({ id: request.id, type: "check", misspelled });
      return;
    }

    if (request.type === "suggest") {
      const suggestions = dict.suggest(request.word, request.limit ?? 5);
      post({ id: request.id, type: "suggest", suggestions });
    }
  } catch (error) {
    post({
      id: request.id,
      type: "error",
      message: error instanceof Error ? error.message : "Falha no corretor ortográfico.",
    });
  }
});

void loadDictionary()
  .then(() => post({ id: 0, type: "ready" }))
  .catch((error: unknown) => {
    post({
      id: 0,
      type: "error",
      message: error instanceof Error ? error.message : "Falha ao iniciar o Hunspell.",
    });
  });

function post(message: SpellcheckResponse) {
  self.postMessage(message);
}
