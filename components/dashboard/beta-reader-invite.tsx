"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  BetaInviteConfirm,
  betaInviteConfirmCopy,
} from "@/components/dashboard/beta-invite-confirm";
import type { BetaReaderCardState } from "@/lib/beta-reader/dal";
import type { BetaReaderInviteStatus } from "@/src/db/schema";
import { cn } from "@/lib/utils";
import {
  inviteBetaReader,
  respondBetaReaderInvite,
} from "@/src/actions/beta-reader";

export function BetaReaderInvite({
  profileId,
  profileName,
  state,
}: {
  profileId: string;
  profileName: string;
  state: BetaReaderCardState;
}) {
  const router = useRouter();
  const [card, setCard] = useState(state);
  const [error, setError] = useState<string>();
  const [decision, setDecision] = useState<{
    inviteId: string;
    authorName: string;
    accept: boolean;
  } | null>(null);
  const [pending, startTransition] = useTransition();
  const visibleIncoming = card.incoming.filter((invite) => invite.status !== "declined");
  const showOutgoing = card.canInvite || card.outgoing != null;

  if (!showOutgoing && visibleIncoming.length === 0) return null;

  function invite() {
    setError(undefined);
    startTransition(async () => {
      const result = await inviteBetaReader(profileId);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setCard((current) => ({
        ...current,
        outgoing: { id: result.id, status: result.status },
      }));
      router.refresh();
    });
  }

  function respond(inviteId: string, accept: boolean) {
    setError(undefined);
    startTransition(async () => {
      const result = await respondBetaReaderInvite(inviteId, accept);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setDecision(null);
      setCard((current) => ({
        ...current,
        incoming: current.incoming.flatMap((invite) => {
          if (invite.id !== inviteId) return [invite];
          if (result.status === "declined") return [];
          return [{ ...invite, status: result.status }];
        }),
      }));
      router.refresh();
    });
  }

  return (
    <div className="mt-5 border-t border-ink/10 pt-4">
      {showOutgoing ? (
        <OutgoingInvite
          profileName={profileName}
          status={card.outgoing?.status ?? null}
          pending={pending}
          onInvite={invite}
        />
      ) : null}
      {visibleIncoming.length > 0 ? (
        <ul className={cn("flex flex-col gap-3", showOutgoing && "mt-4")}>
          {visibleIncoming.map((invite) => (
            <li key={invite.id}>
              <IncomingInvite
                authorName={invite.authorName}
                status={invite.status}
                pending={pending}
                onAccept={() =>
                  setDecision({ inviteId: invite.id, authorName: invite.authorName, accept: true })
                }
                onDecline={() =>
                  setDecision({ inviteId: invite.id, authorName: invite.authorName, accept: false })
                }
              />
            </li>
          ))}
        </ul>
      ) : null}
      {error && !decision ? <p className="mt-2 text-sm text-ink/70">{error}</p> : null}
      {decision ? (
        <ProfileDecision
          authorName={decision.authorName}
          accept={decision.accept}
          pending={pending}
          error={error}
          onConfirm={() => respond(decision.inviteId, decision.accept)}
          onOpenChange={(open) => {
            if (!open) setDecision(null);
          }}
        />
      ) : null}
    </div>
  );
}

function ProfileDecision({
  authorName,
  accept,
  pending,
  error,
  onConfirm,
  onOpenChange,
}: {
  authorName: string;
  accept: boolean;
  pending: boolean;
  error?: string;
  onConfirm: () => void;
  onOpenChange: (open: boolean) => void;
}) {
  const copy = betaInviteConfirmCopy(accept ? "accept" : "decline", authorName);
  return (
    <BetaInviteConfirm
      open
      title={copy.title}
      description={copy.description}
      confirmLabel={copy.confirm}
      pending={pending}
      error={error}
      onConfirm={onConfirm}
      onOpenChange={onOpenChange}
    />
  );
}

function OutgoingInvite({
  profileName,
  status,
  pending,
  onInvite,
}: {
  profileName: string;
  status: BetaReaderInviteStatus | null;
  pending: boolean;
  onInvite: () => void;
}) {
  if (status === "accepted") {
    return (
      <p className="text-sm text-ink/70">
        {profileName} confirmou o convite e é Leitor Beta.
      </p>
    );
  }

  if (status === "pending") {
    return (
      <p className="text-sm text-ink/70">
        Convite enviado. Aguardando o aceite de {profileName}.
      </p>
    );
  }

  return (
    <div className="flex flex-col items-start gap-2">
      {status === "declined" ? (
        <p className="text-sm text-ink/70">{profileName} recusou o convite.</p>
      ) : null}
      <button
        type="button"
        onClick={onInvite}
        disabled={pending}
        className="inline-flex min-h-11 items-center rounded-full bg-ink px-4 text-sm font-medium text-paper transition hover:bg-ink/90 disabled:opacity-60"
      >
        {pending ? "Enviando…" : status === "declined" ? "Convidar de novo" : "Convidar como Leitor Beta"}
      </button>
    </div>
  );
}

function IncomingInvite({
  authorName,
  status,
  pending,
  onAccept,
  onDecline,
}: {
  authorName: string;
  status: BetaReaderInviteStatus;
  pending: boolean;
  onAccept: () => void;
  onDecline: () => void;
}) {
  if (status === "accepted") {
    return (
      <p className="text-sm text-ink/70">
        Você confirmou o convite de {authorName} e é Leitor Beta.
      </p>
    );
  }

  if (status !== "pending") return null;

  return (
    <div className="flex flex-col items-start gap-3">
      <p className="text-sm leading-relaxed text-ink/75">
        {authorName} convidou você para ser Leitor Beta.
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onAccept}
          disabled={pending}
          className="inline-flex min-h-11 items-center rounded-full bg-ink px-4 text-sm font-medium text-paper transition hover:bg-ink/90 disabled:opacity-60"
        >
          {pending ? "Aguarde…" : "Aceitar"}
        </button>
        <button
          type="button"
          onClick={onDecline}
          disabled={pending}
          className="inline-flex min-h-11 items-center rounded-full border border-ink/15 bg-white/70 px-4 text-sm text-ink/75 transition hover:text-ink disabled:opacity-60"
        >
          {pending ? "Aguarde…" : "Recusar"}
        </button>
      </div>
    </div>
  );
}
