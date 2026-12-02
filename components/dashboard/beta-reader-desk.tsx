"use client";

import {
  Children,
  useLayoutEffect,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import {
  BetaInviteConfirm,
  betaInviteConfirmCopy,
  type BetaInviteDecision,
} from "@/components/dashboard/beta-invite-confirm";
import { BetaInviteSearch } from "@/components/dashboard/beta-invite-search";
import { ProfileLink } from "@/components/dashboard/profile-link";
import type { AuthorBetaDesk, AuthorBetaPerson } from "@/lib/beta-reader/dal";
import { cn } from "@/lib/utils";
import {
  cancelBetaReaderRequest,
  leaveBetaReaderInvite,
  respondBetaReaderInvite,
  respondBetaReaderRequest,
  withdrawBetaReaderInvite,
} from "@/src/actions/beta-reader";

export function BetaReaderDesk({ desk }: { desk: AuthorBetaDesk }) {
  const router = useRouter();
  const [sent, setSent] = useState(desk.sent);
  const [requests, setRequests] = useState(desk.requests);
  const [sentRequests, setSentRequests] = useState(desk.sentRequests);
  const [betas, setBetas] = useState(desk.betas);
  const [received, setReceived] = useState(desk.received);
  const [error, setError] = useState<string>();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<{
    inviteId: string;
    name: string;
    kind: BetaInviteDecision;
  } | null>(null);
  const [, startTransition] = useTransition();

  function ask(person: AuthorBetaPerson, kind: BetaInviteDecision) {
    setError(undefined);
    setConfirm({ inviteId: person.inviteId, name: person.name, kind });
  }

  function run(inviteId: string, task: () => Promise<{ ok: boolean; error?: string }>, apply: () => void) {
    setError(undefined);
    setBusyId(inviteId);
    startTransition(async () => {
      const result = await task();
      setBusyId(null);
      if (!result.ok) {
        setError(result.error ?? "Não foi possível atualizar o convite.");
        return;
      }
      setConfirm(null);
      apply();
      router.refresh();
    });
  }

  function commit() {
    if (!confirm) return;
    const { inviteId, kind } = confirm;
    if (kind === "withdraw") {
      run(
        inviteId,
        () => withdrawBetaReaderInvite(inviteId),
        () => setSent((current) => current.filter((item) => item.inviteId !== inviteId)),
      );
      return;
    }
    if (kind === "remove") {
      run(
        inviteId,
        () => withdrawBetaReaderInvite(inviteId),
        () => setBetas((current) => current.filter((item) => item.inviteId !== inviteId)),
      );
      return;
    }
    if (kind === "leave") {
      run(
        inviteId,
        () => leaveBetaReaderInvite(inviteId),
        () => setReceived((current) => current.filter((item) => item.inviteId !== inviteId)),
      );
      return;
    }
    if (kind === "accept-request") {
      const person = requests.find((item) => item.inviteId === inviteId);
      run(
        inviteId,
        () => respondBetaReaderRequest(inviteId, true),
        () => {
          setRequests((current) => current.filter((item) => item.inviteId !== inviteId));
          if (person) {
            setBetas((current) => [
              { ...person, status: "accepted" },
              ...current.filter((item) => item.inviteId !== inviteId),
            ]);
          }
        },
      );
      return;
    }
    if (kind === "decline-request") {
      run(
        inviteId,
        () => respondBetaReaderRequest(inviteId, false),
        () => setRequests((current) => current.filter((item) => item.inviteId !== inviteId)),
      );
      return;
    }
    if (kind === "cancel-request") {
      run(
        inviteId,
        () => cancelBetaReaderRequest(inviteId),
        () => setSentRequests((current) => current.filter((item) => item.inviteId !== inviteId)),
      );
      return;
    }
    if (kind === "accept") {
      run(
        inviteId,
        () => respondBetaReaderInvite(inviteId, true),
        () =>
          setReceived((current) =>
            current.map((item) =>
              item.inviteId === inviteId ? { ...item, status: "accepted" } : item,
            ),
          ),
      );
      return;
    }
    run(
      inviteId,
      () => respondBetaReaderInvite(inviteId, false),
      () => setReceived((current) => current.filter((item) => item.inviteId !== inviteId)),
    );
  }

  const pendingLabel = `${sent.length.toLocaleString("pt-BR")} ${sent.length === 1 ? "pendente" : "pendentes"}`;

  return (
    <div className="flex flex-col gap-6">
      <p className="text-xs text-[#7b7567]">
        Pedidos de quem quer ser seu Leitor Beta, convites que você enviou, quem já confirmou e os convites de outros autores para você.
      </p>

      <BetaGroup
        title="Pedidos recebidos"
        meta={requestLabel(requests.length)}
        empty="Nenhum leitor pediu para ser seu Leitor Beta."
        detail="Pediu para ser seu Leitor Beta"
        people={requests}
        renderAction={(person) => (
          <div className="flex flex-wrap gap-2">
            <DeskButton
              tone="solid"
              busy={busyId === person.inviteId}
              onClick={() => ask(person, "accept-request")}
            >
              Aceitar
            </DeskButton>
            <DeskButton
              busy={busyId === person.inviteId}
              onClick={() => ask(person, "decline-request")}
            >
              Recusar
            </DeskButton>
          </div>
        )}
      />

      <BetaGroup
        title="Convites enviados"
        meta={pendingLabel}
        empty="Nenhum convite aguardando aceite."
        detail="Aguardando aceite"
        people={sent}
        toolbar={
          <BetaInviteSearch
            onInvited={(person) => {
              if (person.status === "accepted") {
                setRequests((current) =>
                  current.filter((item) => item.userId !== person.userId),
                );
                setBetas((current) => [
                  person,
                  ...current.filter((item) => item.userId !== person.userId),
                ]);
              } else {
                setSent((current) => [
                  person,
                  ...current.filter((item) => item.userId !== person.userId),
                ]);
              }
              router.refresh();
            }}
          />
        }
        renderAction={(person) => (
          <DeskButton
            busy={busyId === person.inviteId}
            onClick={() => ask(person, "withdraw")}
          >
            Cancelar convite
          </DeskButton>
        )}
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <BetaGroup
        variant="panel"
        title="Leitores Beta confirmados"
        empty="Você ainda não tem Leitores Beta ativos confirmados."
        detail="Confirmado"
        people={betas}
        visibleCount={3}
        renderAction={(person) => (
          <DeskButton
            busy={busyId === person.inviteId}
            onClick={() => ask(person, "remove")}
          >
            Remover
          </DeskButton>
        )}
      />

      <div className="flex flex-col gap-4">
      <BetaGroup
        variant="panel"
        title="Pedidos enviados"
        meta={requestLabel(sentRequests.length)}
        empty="Nenhum pedido aguardando o aceite de um autor. O pedido é feito no perfil dele."
        detail="Aguardando o aceite do autor"
        people={sentRequests}
        renderAction={(person) => (
          <DeskButton
            busy={busyId === person.inviteId}
            onClick={() => ask(person, "cancel-request")}
          >
            Retirar pedido
          </DeskButton>
        )}
      />
      <BetaGroup
        variant="panel"
        title="Convites recebidos"
        empty="Nenhum convite recebido de outros autores no momento."
        detail={(person) => {
          const item = received.find((entry) => entry.inviteId === person.inviteId);
          if (item?.status === "accepted" && item.origin === "request") {
            return "Este autor aceitou o seu pedido";
          }
          if (item?.status === "accepted") return "Você confirmou este convite";
          return "Aguardando o seu aceite";
        }}
        people={received}
        renderAction={(person) => {
          const status = received.find((item) => item.inviteId === person.inviteId)?.status;
          if (status === "accepted") {
            return (
              <DeskButton
                busy={busyId === person.inviteId}
                onClick={() => ask(person, "leave")}
              >
                Encerrar
              </DeskButton>
            );
          }
          return (
            <div className="flex flex-wrap gap-2">
              <DeskButton
                tone="solid"
                busy={busyId === person.inviteId}
                onClick={() => ask(person, "accept")}
              >
                Aceitar
              </DeskButton>
              <DeskButton
                busy={busyId === person.inviteId}
                onClick={() => ask(person, "decline")}
              >
                Recusar
              </DeskButton>
            </div>
          );
        }}
      />
      </div>
      </div>

      {error && !confirm ? <p className="text-xs text-[#a63b2c]">{error}</p> : null}
      {confirm ? (
        <BetaInviteConfirm
          open
          pending={busyId === confirm.inviteId}
          error={error}
          onConfirm={commit}
          onOpenChange={(open) => {
            if (!open) setConfirm(null);
          }}
          {...confirmFields(confirm.kind, confirm.name)}
        />
      ) : null}
    </div>
  );
}

function requestLabel(count: number) {
  return `${count.toLocaleString("pt-BR")} ${count === 1 ? "pedido" : "pedidos"}`;
}

function confirmFields(kind: BetaInviteDecision, name: string) {
  const copy = betaInviteConfirmCopy(kind, name);
  return {
    title: copy.title,
    description: copy.description,
    confirmLabel: copy.confirm,
  };
}

function BetaGroup({
  title,
  meta,
  empty,
  detail,
  people,
  variant = "list",
  visibleCount,
  toolbar,
  renderAction,
}: {
  title: string;
  meta?: string;
  empty: string;
  detail?: string | ((person: AuthorBetaPerson) => string);
  people: AuthorBetaPerson[];
  variant?: "list" | "panel";
  visibleCount?: number;
  toolbar?: ReactNode;
  renderAction: (person: AuthorBetaPerson) => ReactNode;
}) {
  const cards = people.map((person) => (
    <li
      key={person.inviteId}
      className="flex flex-col gap-4 rounded-2xl border border-[#ede9df] bg-[#faf9f6] p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="min-w-0">
        <ProfileLink
          userId={person.userId}
          name={person.name}
          image={person.image}
          author={person.author}
        />
        <p className="mt-0.5 text-[11px] text-[#807a6d]">
          {typeof detail === "function" ? detail(person) : detail} · {formatWhen(person.createdAt)}
        </p>
      </div>
      {renderAction(person)}
    </li>
  ));

  if (variant === "panel") {
    return (
      <section className="rounded-2xl border border-[#eeebe2] bg-[#fcfbfa] p-4">
        <div className="mb-1.5 flex items-center justify-between gap-3">
          <h3 className="text-xs font-bold text-[#454139]">{title}</h3>
          <span className="text-xs font-bold text-[#868072] tabular-nums">
            {people.length.toLocaleString("pt-BR")}
          </span>
        </div>
        {toolbar ? <div className="mt-3">{toolbar}</div> : null}
        {people.length === 0 ? (
          <p className={cn("text-xs text-[#8c8678]", toolbar && "mt-3")}>{empty}</p>
        ) : (
          <ProfileList className="mt-3 flex flex-col gap-3" visibleCount={visibleCount}>
            {cards}
          </ProfileList>
        )}
      </section>
    );
  }

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-xs font-bold tracking-wider text-[#454139] uppercase">{title}</h3>
        {meta ? <span className="text-[11px] font-medium text-[#868072]">{meta}</span> : null}
      </div>
      {toolbar}
      {people.length === 0 ? (
        <p className="text-xs text-[#8c8678]">{empty}</p>
      ) : (
        <ProfileList className="flex flex-col gap-3" visibleCount={visibleCount}>
          {cards}
        </ProfileList>
      )}
    </section>
  );
}

function ProfileList({
  className,
  visibleCount,
  children,
}: {
  className: string;
  visibleCount?: number;
  children: ReactNode;
}) {
  const ref = useRef<HTMLUListElement>(null);
  const [maxHeight, setMaxHeight] = useState<number>();
  const count = Children.count(children);
  const limited = visibleCount != null && count > visibleCount;

  useLayoutEffect(() => {
    const list = ref.current;
    const limit = visibleCount;
    if (!list || !limited || limit == null) return;
    const scroller: HTMLUListElement = list;
    const slots = limit;

    function measure() {
      const item = scroller.children.item(slots - 1);
      if (!(item instanceof HTMLElement)) return;
      const next = Math.ceil(
        item.getBoundingClientRect().bottom -
          scroller.getBoundingClientRect().top +
          scroller.scrollTop,
      );
      setMaxHeight((current) => (current === next ? current : next));
    }

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    for (const child of list.children) {
      if (child instanceof HTMLElement) observer.observe(child);
    }
    return () => observer.disconnect();
  }, [limited, visibleCount, count]);

  return (
    <ul
      ref={ref}
      className={cn(
        className,
        limited &&
          "max-h-[30rem] overflow-y-auto overscroll-y-contain scrollbar-none md:max-h-[18.5rem]",
      )}
      style={limited && maxHeight ? { maxHeight } : undefined}
    >
      {children}
    </ul>
  );
}

function DeskButton({
  children,
  onClick,
  busy,
  tone = "quiet",
}: {
  children: string;
  onClick: () => void;
  busy: boolean;
  tone?: "quiet" | "solid";
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className={cn(
        "inline-flex min-h-11 items-center justify-center self-start rounded-full px-4 text-xs font-medium transition disabled:opacity-60 sm:self-center",
        tone === "solid"
          ? "bg-[#211f1c] text-white hover:bg-black"
          : "border border-[#ded8c9] bg-white text-[#6a6356] hover:bg-[#f1ede3]",
      )}
    >
      {busy ? "Aguarde…" : children}
    </button>
  );
}

function formatWhen(iso: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "America/Sao_Paulo",
  }).format(new Date(iso));
}
