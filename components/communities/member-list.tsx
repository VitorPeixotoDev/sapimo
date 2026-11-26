"use client";

import { useEffect, useState } from "react";
import { Loader2, Search } from "lucide-react";
import { AuthorLink } from "@/components/dashboard/author-link";
import { MemberActions } from "@/components/communities/member-actions";
import { roleLabel } from "@/lib/communities/text";
import type { CommunityMemberRole, CommunityMemberView } from "@/lib/communities/types";
import { searchCommunityMembers } from "@/src/actions/communities";

export function MemberList({
  slug,
  viewerRole,
  members,
  memberCount,
}: {
  slug: string;
  viewerRole: CommunityMemberRole | null;
  members: CommunityMemberView[];
  memberCount: number;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState(members);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const term = query.trim();

  useEffect(() => {
    setResults(members);
  }, [members]);

  useEffect(() => {
    if (!term) {
      setSearching(false);
      setError(null);
      setResults(members);
      return;
    }

    let cancelled = false;
    const handle = window.setTimeout(() => {
      setSearching(true);
      void searchCommunityMembers(slug, term).then((result) => {
        if (cancelled) return;
        setSearching(false);
        if (!result.ok) {
          setError(result.error);
          return;
        }
        setError(null);
        setResults(result.members);
      });
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(handle);
    };
  }, [members, slug, term]);

  return (
    <aside className="h-fit min-w-0 rounded-[28px] border border-white/60 bg-white/75 p-4 shadow-sm shadow-black/5">
      <h2 className="text-sm font-medium text-ink">Membros</h2>
      <label className="relative mt-3 block">
        <span className="sr-only">Buscar membros pelo nome ou @usuário</span>
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink/40"
          strokeWidth={1.6}
        />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Buscar por nome ou @usuário"
          className="h-10 w-full min-w-0 rounded-2xl border border-ink/15 bg-white/80 pr-3 pl-9 text-sm text-ink outline-none"
        />
      </label>
      {searching ? (
        <p className="mt-3 inline-flex items-center gap-2 text-xs text-ink/45">
          <Loader2 className="size-3.5 animate-spin" />
          Buscando
        </p>
      ) : null}
      {error ? <p className="mt-3 text-xs text-red-700">{error}</p> : null}
      {results.length === 0 ? (
        <p className="mt-3 text-sm leading-relaxed text-ink/60">
          {term
            ? "Nenhum membro com esse nome ou usuário."
            : "Esta comunidade ainda não tem membros."}
        </p>
      ) : (
        <ul className="mt-3 space-y-3">
          {results.map((member) => (
            <li key={member.userId} className="space-y-2">
              <div className="flex min-w-0 items-center justify-between gap-2">
                <div className="min-w-0">
                  <AuthorLink authorId={member.userId} name={member.name} image={member.image} />
                  <p className="truncate pl-10 text-[11px] text-ink/45">@{member.username}</p>
                </div>
                <span className="shrink-0 text-[11px] text-ink/45">{roleLabel(member.role)}</span>
              </div>
              {viewerRole === "owner" && member.role !== "owner" ? (
                <MemberActions slug={slug} userId={member.userId} role={member.role} />
              ) : null}
            </li>
          ))}
        </ul>
      )}
      {!term && memberCount > members.length ? (
        <p className="mt-3 text-xs text-ink/45">
          Mostrando {members.length} de {memberCount}. A busca encontra os demais pelo nome ou @usuário.
        </p>
      ) : null}
    </aside>
  );
}
