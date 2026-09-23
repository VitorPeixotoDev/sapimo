"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { createAuthorCommunity } from "@/src/actions/community";

export function CommunityCreate({ defaultName }: { defaultName: string }) {
  const router = useRouter();
  const [name, setName] = useState(defaultName);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <form
      className="rounded-[28px] border border-white/60 bg-white/75 p-6 shadow-sm shadow-black/5"
      onSubmit={(event) => {
        event.preventDefault();
        setPending(true);
        setError(null);
        void createAuthorCommunity(name).then((result) => {
          setPending(false);
          if (!result.ok) setError(result.error);
          else router.refresh();
        });
      }}
    >
      <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
        Presença
      </p>
      <h1 className="mt-2 text-2xl font-medium tracking-tight text-ink">
        Criar comunidade
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-ink/65">
        O nome começa como Comunidade e o seu nome. Você pode trocá-lo antes de criar.
      </p>
      <label className="mt-6 block text-sm font-medium text-ink" htmlFor="community-name">
        Nome da comunidade
      </label>
      <input
        id="community-name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        maxLength={80}
        className="mt-2 h-12 w-full rounded-2xl border border-ink/15 bg-white/80 px-4 text-ink outline-none"
      />
      {error ? <p className="mt-3 text-sm text-red-700">{error}</p> : null}
      <button
        type="submit"
        disabled={pending || name.trim().length < 2}
        className="mt-5 inline-flex h-12 items-center rounded-2xl bg-ink px-5 text-sm font-medium text-paper disabled:opacity-40"
      >
        {pending ? <Loader2 className="size-4 animate-spin" /> : "Criar comunidade"}
      </button>
    </form>
  );
}
