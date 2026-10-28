"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { TOPIC_CONTENT_MAX, TOPIC_TITLE_MAX } from "@/lib/communities/limits";
import { topicHref } from "@/lib/communities/paths";
import { createTopic } from "@/src/actions/communities";

export function TopicForm({ slug }: { slug: string }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      className="rounded-[28px] border border-white/60 bg-white/75 p-6 shadow-sm shadow-black/5"
      onSubmit={(event) => {
        event.preventDefault();
        setPending(true);
        setError(null);
        void createTopic(slug, title, content).then((result) => {
          setPending(false);
          if (!result.ok) {
            setError(result.error);
            return;
          }
          router.push(topicHref(slug, result.topicId));
          router.refresh();
        });
      }}
    >
      <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
        Tópico
      </p>
      <h1 className="mt-2 text-2xl font-medium tracking-tight text-ink">Novo tópico</h1>
      <label className="mt-6 block text-sm font-medium text-ink" htmlFor="topic-title">
        Título
      </label>
      <input
        id="topic-title"
        value={title}
        maxLength={TOPIC_TITLE_MAX}
        onChange={(event) => setTitle(event.target.value)}
        className="mt-2 h-12 w-full rounded-2xl border border-ink/15 bg-white/80 px-4 text-ink outline-none"
      />
      <label className="mt-5 block text-sm font-medium text-ink" htmlFor="topic-content">
        Mensagem
      </label>
      <textarea
        id="topic-content"
        value={content}
        maxLength={TOPIC_CONTENT_MAX}
        rows={10}
        onChange={(event) => setContent(event.target.value)}
        className="mt-2 w-full rounded-2xl border border-ink/15 bg-white/80 px-4 py-3 text-sm leading-relaxed text-ink outline-none"
      />
      {error ? <p className="mt-3 text-sm text-red-700">{error}</p> : null}
      <button
        type="submit"
        disabled={pending || title.trim().length < 2 || content.trim().length < 1}
        className="mt-5 inline-flex h-12 items-center rounded-2xl bg-ink px-5 text-sm font-medium text-paper disabled:opacity-40"
      >
        {pending ? <Loader2 className="size-4 animate-spin" /> : "Publicar tópico"}
      </button>
    </form>
  );
}
