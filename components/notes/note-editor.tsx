"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import { DesktopInstallControl } from "@/components/pwa/desktop-install-control";
import { ORIGINAIS_HREF } from "@/lib/dashboard/section";
import { NOTES_DRAWER_HREF, type OwnedNote } from "@/lib/notes/types";
import { createOwnedNote, updateOwnedNote } from "@/src/actions/notes";

export function NoteEditor({ note }: { note?: OwnedNote }) {
  const router = useRouter();
  const [title, setTitle] = useState(note?.title ?? "");
  const [body, setBody] = useState(note?.body ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    setSaving(true);
    setError(undefined);
    try {
      const result = note
        ? await updateOwnedNote(note.id, { title, body })
        : await createOwnedNote({ title, body });
      if (!result.ok) {
        setError(result.error);
        setSaving(false);
        return;
      }
      router.push(NOTES_DRAWER_HREF);
      router.refresh();
    } catch {
      setError("Não foi possível salvar a anotação. Tente de novo.");
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      className="flex min-h-dvh w-full flex-col"
    >
      <header className="flex items-center justify-between gap-3 px-4 py-4 sm:px-8">
        <Link
          href={ORIGINAIS_HREF}
          className="inline-flex h-11 items-center gap-2 rounded-2xl px-2 text-sm text-ink/70 transition hover:text-ink"
        >
          <ArrowLeft className="size-4" strokeWidth={1.6} />
          Originais
        </Link>
        <div className="flex items-center gap-2">
          <DesktopInstallControl variant="toolbar" />
          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-11 items-center justify-center rounded-2xl bg-ink px-5 text-sm font-medium text-paper shadow-lg shadow-black/10 transition hover:opacity-90 disabled:opacity-50"
          >
            {saving ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="size-4 animate-spin" />
                Salvando…
              </span>
            ) : (
              "Salvar"
            )}
          </button>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-5 pb-12 sm:px-8">
        <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
          Anotação
        </p>
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Título (opcional)"
          maxLength={180}
          aria-label="Título da anotação"
          className="mt-3 w-full bg-transparent text-3xl font-medium tracking-tight text-ink outline-none placeholder:text-ink/30"
        />
        <textarea
          value={body}
          onChange={(event) => setBody(event.target.value)}
          placeholder="Escreva à vontade."
          aria-label="Texto da anotação"
          autoFocus
          className="mt-6 min-h-[55vh] w-full flex-1 resize-none bg-transparent text-lg leading-relaxed text-ink outline-none placeholder:text-ink/35"
          style={{ fontFamily: "var(--font-lora), Georgia, serif" }}
        />
        {error ? (
          <p className="mt-4 text-sm text-rose-700" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </form>
  );
}
