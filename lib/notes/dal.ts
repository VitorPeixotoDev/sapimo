import { and, desc, eq } from "drizzle-orm";
import { requireAuthorWorkspace } from "@/lib/dashboard/viewer";
import type { NoteListItem, NoteSaveResult, OwnedNote } from "@/lib/notes/types";
import { db } from "@/src/db";
import { notes } from "@/src/db/schema";

const NOTE_ID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_TITLE_LENGTH = 180;
const MAX_BODY_LENGTH = 100_000;

function normalizeBody(body: string) {
  return body.replace(/\r\n/g, "\n").trim();
}

function resolveTitle(title: string | undefined, body: string) {
  const explicit = title?.trim().replace(/\s+/g, " ").slice(0, MAX_TITLE_LENGTH);
  if (explicit) return explicit;

  const firstLine = body
    .split("\n")
    .map((line) => line.trim())
    .find(Boolean);
  if (!firstLine) return "Sem título";

  const compact = firstLine.replace(/\s+/g, " ");
  return compact.length > 80 ? `${compact.slice(0, 79).trimEnd()}…` : compact;
}

function prepareNote(input: {
  title?: string;
  body: string;
}): { ok: true; title: string; body: string } | { ok: false; error: string } {
  const body = normalizeBody(input.body);
  if (!body) {
    return { ok: false, error: "Escreva algo antes de salvar." };
  }
  if (body.length > MAX_BODY_LENGTH) {
    return { ok: false, error: "A anotação passou do limite de texto." };
  }

  return { ok: true, title: resolveTitle(input.title, body), body };
}

function toListItem(row: { id: string; title: string; updatedAt: Date }): NoteListItem {
  return {
    id: row.id,
    title: row.title,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listOwnedNotes(): Promise<NoteListItem[]> {
  const { userId } = await requireAuthorWorkspace();
  const rows = await db
    .select({
      id: notes.id,
      title: notes.title,
      updatedAt: notes.updatedAt,
    })
    .from(notes)
    .where(eq(notes.userId, userId))
    .orderBy(desc(notes.updatedAt));

  return rows.map(toListItem);
}

export async function getOwnedNote(noteId: string): Promise<OwnedNote | null> {
  if (!NOTE_ID_RE.test(noteId)) return null;

  const { userId } = await requireAuthorWorkspace();
  const [row] = await db
    .select({
      id: notes.id,
      title: notes.title,
      body: notes.body,
      updatedAt: notes.updatedAt,
    })
    .from(notes)
    .where(and(eq(notes.id, noteId), eq(notes.userId, userId)))
    .limit(1);

  if (!row) return null;

  return {
    id: row.id,
    title: row.title,
    body: row.body,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function createOwnedNote(input: {
  title?: string;
  body: string;
}): Promise<NoteSaveResult> {
  const prepared = prepareNote(input);
  if (!prepared.ok || !prepared.title || !prepared.body) return prepared;

  const { userId } = await requireAuthorWorkspace();
  await db.insert(notes).values({
    userId,
    title: prepared.title,
    body: prepared.body,
  });

  return { ok: true };
}

export async function updateOwnedNote(
  noteId: string,
  input: { title?: string; body: string },
): Promise<NoteSaveResult> {
  if (!NOTE_ID_RE.test(noteId)) {
    return { ok: false, error: "Não foi possível salvar a anotação." };
  }

  const prepared = prepareNote(input);
  if (!prepared.ok || !prepared.title || !prepared.body) return prepared;

  const { userId } = await requireAuthorWorkspace();
  const [updated] = await db
    .update(notes)
    .set({
      title: prepared.title,
      body: prepared.body,
      updatedAt: new Date(),
    })
    .where(and(eq(notes.id, noteId), eq(notes.userId, userId)))
    .returning({ id: notes.id });

  if (!updated) {
    return { ok: false, error: "Não foi possível salvar a anotação." };
  }

  return { ok: true };
}

export async function deleteOwnedNote(noteId: string) {
  if (!NOTE_ID_RE.test(noteId)) return false;

  const { userId } = await requireAuthorWorkspace();
  const [deleted] = await db
    .delete(notes)
    .where(and(eq(notes.id, noteId), eq(notes.userId, userId)))
    .returning({ id: notes.id });

  return Boolean(deleted);
}
