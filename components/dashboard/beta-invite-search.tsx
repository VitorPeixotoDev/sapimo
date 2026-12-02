"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Search } from "lucide-react";
import { ProfileLink } from "@/components/dashboard/profile-link";
import type {
  AuthorBetaPerson,
  BetaInviteCandidate,
  BetaInviteRelation,
} from "@/lib/beta-reader/dal";
import { cn } from "@/lib/utils";
import { inviteBetaReader, searchBetaInvitees } from "@/src/actions/beta-reader";

export function BetaInviteSearch({
  onInvited,
}: {
  onInvited: (person: AuthorBetaPerson) => void;
}) {
  const [query, setQuery] = useState("");
  const [people, setPeople] = useState<BetaInviteCandidate[]>([]);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState<string>();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const requestId = useRef(0);

  useEffect(() => {
    const ticket = ++requestId.current;
    const term = query.trim();
    const folded = term.replace(/^@+/, "");
    if (folded.length < 2 && !term.includes("@")) {
      setPeople([]);
      setSearching(false);
      setSearched(false);
      setError(undefined);
      return;
    }

    setSearching(true);
    const timer = window.setTimeout(() => {
      void searchBetaInvitees(term)
        .then((result) => {
          if (ticket !== requestId.current) return;
          setSearching(false);
          setSearched(true);
          if (!result.ok) {
            setPeople([]);
            setError(result.error);
            return;
          }
          setError(undefined);
          setPeople(result.people);
        })
        .catch(() => {
          if (ticket !== requestId.current) return;
          setSearching(false);
          setSearched(true);
          setPeople([]);
          setError("Não foi possível buscar os usuários.");
        });
    }, 280);

    return () => window.clearTimeout(timer);
  }, [query]);

  function invite(person: BetaInviteCandidate) {
    setError(undefined);
    setBusyId(person.userId);
    startTransition(async () => {
      const result = await inviteBetaReader(person.userId);
      setBusyId(null);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      const relation: BetaInviteRelation =
        result.status === "accepted" ? "beta" : "invited";
      setPeople((current) =>
        current.map((item) =>
          item.userId === person.userId ? { ...item, relation } : item,
        ),
      );
      onInvited({
        inviteId: result.id,
        userId: person.userId,
        name: person.name,
        image: person.image,
        author: person.author,
        createdAt: new Date().toISOString(),
        origin: result.origin,
        status: result.status,
      });
    });
  }

  return (
    <div className="space-y-3">
      <label htmlFor="beta-invite-search" className="text-xs text-[#7b7567]">
        Buscar usuários da Sapimo para enviar um convite
      </label>
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#8c8678]" />
        <input
          id="beta-invite-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Nome, @usuário, clube ou e-mail"
          autoComplete="off"
          className="w-full rounded-2xl border border-[#ede9df] bg-white py-3 pr-4 pl-10 text-sm text-[#211f1c] outline-none placeholder:text-[#9a9488] focus:border-[#cfc8b8]"
        />
      </div>
      {error ? <p className="text-xs text-[#a63b2c]">{error}</p> : null}
      {searching ? <p className="text-xs text-[#8c8678]">Buscando…</p> : null}
      {searched && !searching && people.length === 0 && !error ? (
        <p className="text-xs text-[#8c8678]">Nenhum usuário da Sapimo encontrado para essa busca.</p>
      ) : null}
      {people.length > 0 ? (
        <ul aria-label="Usuários da Sapimo" className="flex flex-col gap-2">
          {people.map((person) => (
            <li
              key={person.userId}
              className="flex flex-col gap-3 rounded-2xl border border-[#ede9df] bg-white p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <ProfileLink
                  userId={person.userId}
                  name={person.name}
                  image={person.image}
                  author={person.author}
                />
                <p className="mt-0.5 truncate pl-9 text-[11px] text-[#807a6d]">
                  @{person.username}
                  {person.clubName ? ` · ${person.clubName}` : ""}
                </p>
              </div>
              <InviteButton
                relation={person.relation}
                busy={busyId === person.userId}
                onInvite={() => invite(person)}
              />
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function InviteButton({
  relation,
  busy,
  onInvite,
}: {
  relation: BetaInviteRelation;
  busy: boolean;
  onInvite: () => void;
}) {
  const label =
    relation === "beta"
      ? "Leitor beta"
      : relation === "invited"
        ? "Convite enviado"
        : relation === "requested"
          ? "Aceitar pedido"
          : "Convidar";
  const disabled = busy || relation === "beta" || relation === "invited";

  return (
    <button
      type="button"
      onClick={onInvite}
      disabled={disabled}
      className={cn(
        "inline-flex min-h-11 items-center justify-center self-start rounded-full px-4 text-xs font-medium transition disabled:opacity-60 sm:self-center",
        relation === "none" || relation === "requested"
          ? "bg-[#211f1c] text-white hover:bg-black"
          : "border border-[#ded8c9] bg-white text-[#6a6356]",
      )}
    >
      {busy ? "Aguarde…" : label}
    </button>
  );
}
