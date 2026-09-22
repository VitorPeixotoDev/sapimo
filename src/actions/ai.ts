"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import {
  getOwnedChapterContent,
  getOwnedDocument,
  updateChapterContent as updateChapterContentRecord,
  updateManuscriptStructure as updateManuscriptStructureRecord,
} from "@/lib/documents/dal";
import { collectDocumentIds } from "@/lib/manuscript";
import { getLiteraryPreferences } from "@/lib/onboarding";
import { GENRE_OPTIONS, PROSE_OPTIONS, ROLE_OPTIONS } from "@/lib/onboarding/options";
import {
  hasCompleteSapienteLinks,
  sanitizeSapientePlotInput,
  type SapientePlotCard,
  type SapientePlotLink,
} from "@/lib/plot/sapiente";
import { SAPIENTE_LABEL } from "@/lib/sapiente/constants";
import {
  sapienteBriefingNode,
  upsertSapienteBriefing,
  type SapienteBriefingResult,
} from "@/lib/sapiente/content";
import { isLookupTerm, normalizeLemma } from "@/lib/lexicon/normalize";
import { createGroqChatCompletion } from "@/src/lib/groq";

const MAX_PROMPT_LENGTH = 12_000;
const SYSTEM_PROMPT = `Você é o ${SAPIENTE_LABEL} da plataforma Sapimo. Ofereça apontamentos literários densos, concretos e elegantes, em português.`;

export type CreativeFeedbackResult =
  | { success: true; text: string }
  | { success: false; error: string };

export type SapienteAffinitiesResult =
  | { success: true; terms: string[] }
  | { success: false; error: string };

const MAX_AFFINITY_CONTEXT = 480;
const MAX_AFFINITY_TERMS = 12;
const MIN_AFFINITY_TERMS = 4;

export type SapienteChapterBriefingResult =
  | { success: true }
  | { success: false; error: string };

function preferenceContext(
  prefs: Awaited<ReturnType<typeof getLiteraryPreferences>>,
) {
  if (!prefs) return "";

  const role =
    ROLE_OPTIONS.find((option) => option.value === prefs.primaryRole)?.title ??
    prefs.primaryRole;
  const prose =
    PROSE_OPTIONS.find((option) => option.value === prefs.proseStyle)?.title ??
    prefs.proseStyle;
  const genres = prefs.favoriteGenres
    .map(
      (genre) =>
        GENRE_OPTIONS.find((option) => option.value === genre)?.label ?? genre,
    )
    .join(", ");
  const authors = prefs.favoriteAuthors.join(", ");

  return [
    "Leve em conta as preferências literárias deste autor:",
    `- Perfil: ${role}`,
    `- Prosa: ${prose}`,
    genres ? `- Gêneros: ${genres}` : "",
    authors ? `- Autores de referência: ${authors}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

function cardLabel(card: SapientePlotCard) {
  const kind = card.kind === "Cenario" ? "Cenário" : card.kind;
  const body = card.description
    ? `${card.title}: ${card.description}`
    : card.title;
  return `- [${kind}] ${body}`;
}

function describeLinks(cards: SapientePlotCard[], links: SapientePlotLink[]) {
  const byId = new Map(cards.map((card) => [card.id, card]));
  return links
    .map((link) => {
      const source = byId.get(link.sourceId);
      const target = byId.get(link.targetId);
      if (!source || !target) return "";
      return `- ${source.title} (${source.kind}) ↔ ${target.title} (${target.kind})`;
    })
    .filter(Boolean)
    .join("\n");
}

function asNonEmptyString(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function asContinuations(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => asNonEmptyString(item))
    .filter(Boolean)
    .slice(0, 4);
}

function parseBriefingPayload(raw: string): SapienteBriefingResult | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  const source = fenced?.[1]?.trim() ?? trimmed;

  try {
    const parsed = JSON.parse(source) as Record<string, unknown>;
    const briefing = asNonEmptyString(parsed.briefing);
    const tone = asNonEmptyString(parsed.tone);
    const rhythm = asNonEmptyString(parsed.rhythm);
    const continuations = asContinuations(parsed.continuations);
    if (!briefing || !tone || !rhythm || continuations.length < 2) return null;
    return { briefing, tone, rhythm, continuations };
  } catch {
    return null;
  }
}

function parseAffinityTerms(raw: string, word: string) {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  const source = fenced?.[1]?.trim() ?? trimmed;

  let parsed: unknown;
  try {
    parsed = JSON.parse(source);
  } catch {
    return null;
  }

  if (!parsed || typeof parsed !== "object" || !("terms" in parsed)) return null;
  const terms = (parsed as { terms?: unknown }).terms;
  if (!Array.isArray(terms)) return null;

  const blocked = normalizeLemma(word);
  const seen = new Set<string>();
  const cleaned: string[] = [];

  for (const item of terms) {
    if (typeof item !== "string") continue;
    const text = item.replace(/\s+/g, " ").trim();
    if (text.length < 2 || text.length > 72 || !/[\p{L}]/u.test(text)) continue;

    const key = normalizeLemma(text);
    if (!key || key === blocked || seen.has(key)) continue;

    seen.add(key);
    cleaned.push(text);
    if (cleaned.length >= MAX_AFFINITY_TERMS) break;
  }

  return cleaned.length >= MIN_AFFINITY_TERMS ? cleaned : null;
}

export async function suggestSapienteAffinities(input: {
  word: string;
  context?: string;
}): Promise<SapienteAffinitiesResult> {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("Não autorizado.");
  }

  const word = input.word?.trim() ?? "";
  if (!isLookupTerm(word)) {
    return { success: false, error: "Selecione uma palavra válida." };
  }

  const context = (input.context ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_AFFINITY_CONTEXT);

  try {
    const prefs = await getLiteraryPreferences(session.user.id);
    const preference = preferenceContext(prefs);
    const userPrompt = [
      `Palavra consultada: ${word}`,
      context ? `Trecho: ${context}` : "Trecho: (não informado)",
      "",
      "Sugira termos e expressões de português do Brasil na vizinhança semântica dessa palavra, no sentido em que ela aparece no trecho.",
      "Inclua ideias afins, não apenas sinónimos estritos: palavras, locuções curtas e variações de registo que possam substituir a palavra no trecho.",
      "Não repita a palavra consultada nem explique as sugestões.",
      "",
      'Responda apenas um JSON válido: {"terms":["string"]}',
      "terms deve ter entre 8 e 12 itens.",
    ].join("\n");

    const completion = await createGroqChatCompletion({
      messages: [
        {
          role: "system",
          content: [
            `Você é o ${SAPIENTE_LABEL} da plataforma Sapimo.`,
            "Ajuda o autor a encontrar a palavra ou a expressão mais justa.",
            "Responda somente JSON.",
            preference,
          ]
            .filter(Boolean)
            .join("\n\n"),
        },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.7,
      max_completion_tokens: 512,
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "sapiente_affinities",
          strict: true,
          schema: {
            type: "object",
            properties: {
              terms: {
                type: "array",
                items: { type: "string" },
              },
            },
            required: ["terms"],
            additionalProperties: false,
          },
        },
      },
    });

    const terms = parseAffinityTerms(
      completion.choices[0]?.message?.content || "",
      word,
    );
    if (!terms) {
      return {
        success: false,
        error: "O Sapiente não devolveu sugestões utilizáveis.",
      };
    }

    return { success: true, terms };
  } catch (error) {
    console.error("Erro no Sapiente:", error);
    return {
      success: false,
      error: "O Sapiente não conseguiu sugerir agora.",
    };
  }
}

export async function generateCreativeFeedback(
  prompt: string,
): Promise<CreativeFeedbackResult> {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("Não autorizado.");
  }

  const trimmedPrompt = prompt.trim();
  if (!trimmedPrompt) {
    return {
      success: false,
      error: "Informe um trecho ou pergunta para receber apontamentos.",
    };
  }

  try {
    const prefs = await getLiteraryPreferences(session.user.id);
    const context = preferenceContext(prefs);

    const completion = await createGroqChatCompletion({
      messages: [
        {
          role: "system",
          content: context ? `${SYSTEM_PROMPT}\n\n${context}` : SYSTEM_PROMPT,
        },
        {
          role: "user",
          content: trimmedPrompt.slice(0, MAX_PROMPT_LENGTH),
        },
      ],
      temperature: 0.7,
      max_completion_tokens: 1024,
    });

    return {
      success: true,
      text: completion.choices[0]?.message?.content || "",
    };
  } catch (error) {
    console.error("Erro no Sapiente:", error);
    return {
      success: false,
      error: "O Sapiente não conseguiu responder agora.",
    };
  }
}

export async function generateSapienteChapterBriefing(input: {
  documentId: string;
  chapterId: string;
  chapterTitle: string;
  cards: SapientePlotCard[];
  links: SapientePlotLink[];
}): Promise<SapienteChapterBriefingResult> {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("Não autorizado.");
  }

  const documentId = input.documentId?.trim();
  const chapterId = input.chapterId?.trim();
  if (!documentId || !chapterId) {
    return { success: false, error: "Capítulo inválido." };
  }

  const plot = sanitizeSapientePlotInput({
    cards: input.cards,
    links: input.links,
  });
  if (!plot || !hasCompleteSapienteLinks(plot.cards, plot.links)) {
    return {
      success: false,
      error:
        "Ligue ao menos um personagem, uma cena e um cenário neste capítulo.",
    };
  }

  const document = await getOwnedDocument(documentId);
  if (!document) {
    return { success: false, error: "Original não encontrado." };
  }

  if (!collectDocumentIds(document.structure.nodes).includes(chapterId)) {
    return { success: false, error: "Capítulo inválido." };
  }

  const chapterTitle =
    asNonEmptyString(input.chapterTitle).slice(0, 180) || "Capítulo";

  try {
    const prefs = await getLiteraryPreferences(session.user.id);
    const context = preferenceContext(prefs);
    const userPrompt = [
      `Analise as ligações e os contextos da trama do capítulo "${chapterTitle}".`,
      "Escreva um briefing do que deve acontecer neste capítulo, usando só o que os cartões e as ligações sustentam.",
      "Com base nas predileções literárias do autor, sugira tom, ritmo e no mínimo duas possibilidades distintas de continuidade para o texto.",
      "",
      "Cartões:",
      plot.cards.map(cardLabel).join("\n"),
      "",
      "Ligações:",
      describeLinks(plot.cards, plot.links) || "- (sem ligações nomeadas)",
      "",
      "Responda apenas um JSON válido com as chaves:",
      '{"briefing":"string","tone":"string","rhythm":"string","continuations":["string","string"]}',
      "continuations deve ter pelo menos dois itens, cada um uma direção narrativa concreta.",
    ].join("\n");

    const completion = await createGroqChatCompletion({
      messages: [
        {
          role: "system",
          content: context
            ? `${SYSTEM_PROMPT}\n\n${context}\n\nResponda somente JSON.`
            : `${SYSTEM_PROMPT}\n\nResponda somente JSON.`,
        },
        {
          role: "user",
          content: userPrompt.slice(0, MAX_PROMPT_LENGTH),
        },
      ],
      temperature: 0.8,
      max_completion_tokens: 2048,
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "sapiente_briefing",
          strict: true,
          schema: {
            type: "object",
            properties: {
              briefing: { type: "string" },
              tone: { type: "string" },
              rhythm: { type: "string" },
              continuations: {
                type: "array",
                items: { type: "string" },
              },
            },
            required: ["briefing", "tone", "rhythm", "continuations"],
            additionalProperties: false,
          },
        },
      },
    });

    const parsed = parseBriefingPayload(
      completion.choices[0]?.message?.content || "",
    );
    if (!parsed) {
      return {
        success: false,
        error: "O Sapiente não devolveu um briefing utilizável.",
      };
    }

    const current = await getOwnedChapterContent(chapterId);
    const next = upsertSapienteBriefing(current, sapienteBriefingNode(parsed));
    const ok = await updateChapterContentRecord(chapterId, next);
    if (!ok) {
      return {
        success: false,
        error: "Não foi possível gravar o briefing no capítulo.",
      };
    }

    if (document.structure.activeNodeId !== chapterId) {
      await updateManuscriptStructureRecord(documentId, {
        ...document.structure,
        activeNodeId: chapterId,
      });
    }

    revalidatePath(`/editor/${documentId}`);
    revalidatePath(`/editor/${documentId}/trama`);
    return { success: true };
  } catch (error) {
    console.error("Erro no Sapiente:", error);
    return {
      success: false,
      error: "O Sapiente não conseguiu analisar este capítulo agora.",
    };
  }
}
