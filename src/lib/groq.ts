import Groq from "groq-sdk";
import type { ChatCompletionCreateParamsNonStreaming } from "groq-sdk/resources/chat/completions";

const apiKey = process.env.GROQ_API_KEY;

if (!apiKey) {
  throw new Error("A variável GROQ_API_KEY não foi configurada no .env.local");
}

const globalForGroq = globalThis as typeof globalThis & {
  groq?: Groq;
};

export const groq =
  globalForGroq.groq ??
  new Groq({
    apiKey,
  });

if (process.env.NODE_ENV !== "production") {
  globalForGroq.groq = groq;
}

export const GROQ_CHAT_MODELS = [
  "openai/gpt-oss-120b",
  "openai/gpt-oss-20b",
] as const;

function isUnavailableModel(error: unknown) {
  if (!error || typeof error !== "object") return false;
  const status = "status" in error ? Number(error.status) : 0;
  return status === 404;
}

export async function createGroqChatCompletion(
  params: Omit<ChatCompletionCreateParamsNonStreaming, "model">,
) {
  let lastError: unknown;

  for (const model of GROQ_CHAT_MODELS) {
    try {
      return await groq.chat.completions.create({
        ...params,
        model,
      });
    } catch (error) {
      lastError = error;
      if (!isUnavailableModel(error)) throw error;
    }
  }

  throw lastError;
}
