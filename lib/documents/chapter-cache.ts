"use client";

import type { JSONContent } from "@tiptap/react";
import { stripInvalidAnnotationMarksFromJSON } from "@/lib/editor/annotation";
import { localDateKey } from "@/lib/writing-activity";
import { updateChapterContent } from "@/src/actions/documents";

const cache = new Map<string, JSONContent>();
const localEdits = new Set<string>();

export function rememberChapterContent(
  chapterId: string,
  content: JSONContent,
  options?: { dirty?: boolean },
) {
  if (!chapterId) return;
  cache.set(chapterId, content);
  if (options?.dirty) localEdits.add(chapterId);
}

export function recalledChapterContent(chapterId: string) {
  if (!chapterId) return undefined;
  return cache.get(chapterId);
}

export function chapterHasLocalEdits(chapterId: string) {
  return Boolean(chapterId) && localEdits.has(chapterId);
}

export function toPlainJSONContent(content: JSONContent): JSONContent | null {
  try {
    const parsed = JSON.parse(JSON.stringify(content)) as JSONContent;
    if (!parsed || typeof parsed !== "object" || typeof parsed.type !== "string") {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function persistChapterContent(chapterId: string, content: JSONContent) {
  if (!chapterId) return { ok: false };
  const json = toPlainJSONContent(content);
  if (!json) return { ok: false };
  const sanitized = stripInvalidAnnotationMarksFromJSON(json);
  rememberChapterContent(chapterId, sanitized, { dirty: true });
  return updateChapterContent(
    chapterId,
    JSON.stringify(sanitized),
    localDateKey(),
  );
}
