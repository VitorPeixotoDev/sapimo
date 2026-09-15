import type { SpellcheckRequest, SpellcheckResponse } from "./protocol";

type Pending = {
  resolve: (value: SpellcheckResponse) => void;
  reject: (error: Error) => void;
};

let worker: Worker | null = null;
let nextId = 1;
let readyPromise: Promise<void> | null = null;
const pending = new Map<number, Pending>();

function ensureWorker() {
  if (typeof window === "undefined") {
    throw new Error("O corretor só corre no browser.");
  }

  if (worker) return worker;

  worker = new Worker(new URL("./spellcheck.worker.ts", import.meta.url), {
    type: "module",
  });

  worker.addEventListener("message", (event: MessageEvent<SpellcheckResponse>) => {
    const message = event.data;
    const waiter = pending.get(message.id);
    if (!waiter) return;
    pending.delete(message.id);

    if (message.type === "error") {
      waiter.reject(new Error(message.message));
      return;
    }

    waiter.resolve(message);
  });

  worker.addEventListener("error", (event) => {
    console.error("Falha no worker do corretor:", event.message);
  });

  return worker;
}

export function whenSpellcheckReady() {
  readyPromise ??= new Promise<void>((resolve, reject) => {
    const currentWorker = ensureWorker();
    const onMessage = (event: MessageEvent<SpellcheckResponse>) => {
      if (event.data.type === "ready") {
        currentWorker.removeEventListener("message", onMessage);
        resolve();
      }
      if (event.data.type === "error" && event.data.id === 0) {
        currentWorker.removeEventListener("message", onMessage);
        reject(new Error(event.data.message));
      }
    };
    currentWorker.addEventListener("message", onMessage);
  });

  return readyPromise;
}

export async function checkWords(words: string[]) {
  await whenSpellcheckReady();
  if (words.length === 0) return new Set<string>();

  const response = await send({ id: nextId++, type: "check", words });
  if (response.type !== "check") return new Set<string>();
  return new Set(response.misspelled.map((word) => word.toLocaleLowerCase("pt-BR")));
}

export async function suggestWord(word: string, limit = 5) {
  await whenSpellcheckReady();
  const response = await send({ id: nextId++, type: "suggest", word, limit });
  if (response.type !== "suggest") return [];
  return response.suggestions;
}

function send(request: SpellcheckRequest) {
  const currentWorker = ensureWorker();

  return new Promise<SpellcheckResponse>((resolve, reject) => {
    pending.set(request.id, { resolve, reject });
    currentWorker.postMessage(request);
  });
}
