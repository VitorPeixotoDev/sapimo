"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  BetaInviteConfirm,
  betaInviteConfirmCopy,
  type BetaInviteDecision,
} from "@/components/dashboard/beta-invite-confirm";
import type { BetaReaderCardState, BetaReaderLink } from "@/lib/beta-reader/dal";
import type { BetaReaderInviteOrigin, BetaReaderInviteStatus } from "@/src/db/schema";
import { cn } from "@/lib/utils";
import {
  cancelBetaReaderRequest,
  inviteBetaReader,
  requestBetaReader,
  respondBetaReaderInvite,
  respondBetaReaderRequest,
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
    name: string;
    kind: BetaInviteDecision;
  } | null>(null);
  const [pending, startTransition] = useTransition();
  const visibleIncoming = card.incoming.filter((invite) => invite.status !== "declined");
  const showOutgoing = card.canInvite || card.outgoing != null;
  const showPetition = card.petition?.status === "pending" || card.petition?.status === "accepted";
  const showRequest =
    card.canRequest ||
    card.request?.status === "pending" ||
    card.request?.status === "accepted" ||
    card.request?.status === "declined";

  if (!showOutgoing && !showPetition && !showRequest && visibleIncoming.length === 0) return null;

  function invite() {
    setError(undefined);
    startTransition(async () => {
      const result = await inviteBetaReader(profileId);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setCard((current) => applyOwnedLink(current, result));
      router.refresh();
    });
  }

  function ask() {
    setError(undefined);
    startTransition(async () => {
      const result = await requestBetaReader(profileId);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      const open = result.status === "pending" || result.status === "accepted";
      setCard((current) => ({
        ...current,
        request: { id: result.id, status: result.status },
        canRequest: !open,
      }));
      router.refresh();
    });
  }

  function respondInvite(inviteId: string, accept: boolean) {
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
        canRequest: result.status === "pending" || result.status === "accepted" ? false : current.canRequest,
      }));
      router.refresh();
    });
  }

  function respondRequest(inviteId: string, accept: boolean) {
    setError(undefined);
    startTransition(async () => {
      const result = await respondBetaReaderRequest(inviteId, accept);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setDecision(null);
      const open = result.status === "pending" || result.status === "accepted";
      setCard((current) => ({
        ...current,
        petition: open ? { id: result.id, status: result.status } : null,
        canInvite: open ? false : true,
      }));
      router.refresh();
    });
  }

  function cancelRequest(inviteId: string) {
    setError(undefined);
    startTransition(async () => {
      const result = await cancelBetaReaderRequest(inviteId);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setDecision(null);
      setCard((current) => ({
        ...current,
        request: { id: result.id, status: result.status },
        canRequest: true,
      }));
      router.refresh();
    });
  }

  function commit() {
    if (!decision) return;
    if (decision.kind === "accept" || decision.kind === "decline") {
      respondInvite(decision.inviteId, decision.kind === "accept");
      return;
    }
    if (decision.kind === "accept-request" || decision.kind === "decline-request") {
      respondRequest(decision.inviteId, decision.kind === "accept-request");
      return;
    }
    if (decision.kind === "cancel-request") cancelRequest(decision.inviteId);
  }

  const blocks = [showPetition, showOutgoing, showRequest, visibleIncoming.length > 0].filter(Boolean)
    .length;

  return (
    <div className="mt-5 border-t border-ink/10 pt-4">
      <div className={cn("flex flex-col", blocks > 1 && "gap-4")}>
        {showPetition && card.petition ? (
          <Petition
            profileName={profileName}
            status={card.petition.status}
            pending={pending}
            onAccept={() =>
              setDecision({
                inviteId: card.petition!.id,
                name: profileName,
                kind: "accept-request",
              })
            }
            onDecline={() =>
              setDecision({
                inviteId: card.petition!.id,
                name: profileName,
                kind: "decline-request",
              })
            }
          />
        ) : null}
        {showRequest ? (
          <ReaderRequest
            profileName={profileName}
            status={card.request?.status ?? null}
            pending={pending}
            onRequest={ask}
            onCancel={
              card.request?.status === "pending"
                ? () =>
                    setDecision({
                      inviteId: card.request!.id,
                      name: profileName,
                      kind: "cancel-request",
                    })
                : undefined
            }
          />
        ) : null}
        {showOutgoing ? (
          <OutgoingInvite
            profileName={profileName}
            status={card.outgoing?.status ?? null}
            pending={pending}
            onInvite={invite}
          />
        ) : null}
        {visibleIncoming.length > 0 ? (
          <ul className="flex flex-col gap-3">
            {visibleIncoming.map((invite) => (
              <li key={invite.id}>
                <IncomingInvite
                  authorName={invite.authorName}
                  status={invite.status}
                  pending={pending}
                  onAccept={() =>
                    setDecision({ inviteId: invite.id, name: invite.authorName, kind: "accept" })
                  }
                  onDecline={() =>
                    setDecision({ inviteId: invite.id, name: invite.authorName, kind: "decline" })
                  }
                />
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      {error && !decision ? <p className="mt-2 text-sm text-ink/70">{error}</p> : null}
      {decision ? (
        <ProfileDecision
          name={decision.name}
          kind={decision.kind}
          pending={pending}
          error={error}
          onConfirm={commit}
          onOpenChange={(open) => {
            if (!open) setDecision(null);
          }}
        />
      ) : null}
    </div>
  );
}

function applyOwnedLink(
  current: BetaReaderCardState,
  result: { id: string; status: BetaReaderInviteStatus; origin: BetaReaderInviteOrigin },
): BetaReaderCardState {
  const link: BetaReaderLink = { id: result.id, status: result.status };
  if (result.origin === "request") {
    const open = result.status === "pending" || result.status === "accepted";
    return {
      ...current,
      petition: link,
      canInvite: open ? false : current.canInvite,
    };
  }
  return { ...current, outgoing: link };
}

function ProfileDecision({
  name,
  kind,
  pending,
  error,
  onConfirm,
  onOpenChange,
}: {
  name: string;
  kind: BetaInviteDecision;
  pending: boolean;
  error?: string;
  onConfirm: () => void;
  onOpenChange: (open: boolean) => void;
}) {
  const copy = betaInviteConfirmCopy(kind, name);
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
    return <p className="text-sm text-ink/70">{profileName} é seu Leitor Beta.</p>;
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

function ReaderRequest({
  profileName,
  status,
  pending,
  onRequest,
  onCancel,
}: {
  profileName: string;
  status: BetaReaderInviteStatus | null;
  pending: boolean;
  onRequest: () => void;
  onCancel?: () => void;
}) {
  if (status === "accepted") {
    return <p className="text-sm text-ink/70">Você é Leitor Beta de {profileName}.</p>;
  }

  if (status === "pending") {
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="text-sm text-ink/70">
          Pedido enviado. Aguardando o aceite de {profileName}.
        </p>
        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            disabled={pending}
            className="inline-flex min-h-11 items-center rounded-full border border-ink/15 bg-white/70 px-4 text-sm text-ink/75 transition hover:text-ink disabled:opacity-60"
          >
            {pending ? "Aguarde…" : "Retirar pedido"}
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start gap-2">
      {status === "declined" ? (
        <p className="text-sm text-ink/70">O pedido anterior não foi aceito.</p>
      ) : null}
      <button
        type="button"
        onClick={onRequest}
        disabled={pending}
        className="inline-flex min-h-11 items-center rounded-full bg-ink px-4 text-sm font-medium text-paper transition hover:bg-ink/90 disabled:opacity-60"
      >
        {pending ? "Enviando…" : status === "declined" ? "Pedir de novo" : "Pedir para ser Leitor Beta"}
      </button>
    </div>
  );
}

function Petition({
  profileName,
  status,
  pending,
  onAccept,
  onDecline,
}: {
  profileName: string;
  status: BetaReaderInviteStatus;
  pending: boolean;
  onAccept: () => void;
  onDecline: () => void;
}) {
  if (status === "accepted") {
    return <p className="text-sm text-ink/70">{profileName} é seu Leitor Beta.</p>;
  }

  if (status !== "pending") return null;

  return (
    <div className="flex flex-col items-start gap-3">
      <p className="text-sm leading-relaxed text-ink/75">
        {profileName} pediu para ser seu Leitor Beta.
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
