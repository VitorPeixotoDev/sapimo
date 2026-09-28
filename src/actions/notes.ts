"use server";

import { revalidatePath } from "next/cache";
import { ORIGINAIS_HREF } from "@/lib/dashboard/section";
import {
  createOwnedNote as createOwnedNoteRecord,
  deleteOwnedNote as deleteOwnedNoteRecord,
  updateOwnedNote as updateOwnedNoteRecord,
} from "@/lib/notes/dal";
import type { NoteSaveResult } from "@/lib/notes/types";

function refreshNotes(noteId?: string) {
  revalidatePath("/dashboard");
  revalidatePath(ORIGINAIS_HREF);
  if (noteId) revalidatePath(`/anotacao/${noteId}`);
}

export async function createOwnedNote(input: {
  title?: string;
  body: string;
}): Promise<NoteSaveResult> {
  const result = await createOwnedNoteRecord(input);
  if (result.ok) refreshNotes();
  return result;
}

export async function updateOwnedNote(
  noteId: string,
  input: { title?: string; body: string },
): Promise<NoteSaveResult> {
  const result = await updateOwnedNoteRecord(noteId, input);
  if (result.ok) refreshNotes(noteId);
  return result;
}

export async function deleteOwnedNote(noteId: string) {
  const ok = await deleteOwnedNoteRecord(noteId);
  if (ok) refreshNotes(noteId);
  return { ok };
}
