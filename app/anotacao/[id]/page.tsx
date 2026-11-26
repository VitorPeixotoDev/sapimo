import { notFound } from "next/navigation";
import { NoteEditor } from "@/components/notes/note-editor";
import { PaperScene } from "@/components/shell/paper-scene";
import { requireAuthorWorkspace } from "@/lib/dashboard/viewer";
import { getOwnedNote } from "@/lib/notes/dal";

export const metadata = {
  title: "Anotação · Sapimo",
};

export default async function NotePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAuthorWorkspace();
  const { id } = await params;
  const note = await getOwnedNote(id);
  if (!note) notFound();

  return (
    <PaperScene>
      <NoteEditor note={note} />
    </PaperScene>
  );
}
