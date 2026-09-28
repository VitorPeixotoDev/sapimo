export const NEW_NOTE_HREF = "/anotacao/nova";
export const NOTES_DRAWER_ID = "anotacoes" as const;
export const NOTES_DRAWER_HREF = "/dashboard/originais?gaveta=anotacoes";

export type NoteListItem = {
  id: string;
  title: string;
  updatedAt: string;
};

export type OwnedNote = {
  id: string;
  title: string;
  body: string;
  updatedAt: string;
};

export type NoteSaveResult =
  | { ok: true }
  | { ok: false; error: string };
