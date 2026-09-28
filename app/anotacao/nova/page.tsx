import { NoteEditor } from "@/components/notes/note-editor";
import { PaperScene } from "@/components/shell/paper-scene";
import { requireAuthorWorkspace } from "@/lib/dashboard/viewer";

export const metadata = {
  title: "Criar nota · SAPIMO",
};

export default async function NewNotePage() {
  await requireAuthorWorkspace();

  return (
    <PaperScene>
      <NoteEditor />
    </PaperScene>
  );
}
