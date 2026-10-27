"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export type BetaInviteDecision =
  | "accept"
  | "decline"
  | "withdraw"
  | "remove"
  | "leave"
  | "accept-request"
  | "decline-request"
  | "cancel-request";

export function betaInviteConfirmCopy(kind: BetaInviteDecision, name: string) {
  switch (kind) {
    case "accept":
      return {
        title: "Aceitar convite",
        confirm: "Aceitar",
        description: `Confirmar que você será Leitor Beta de ${name}?`,
      };
    case "decline":
      return {
        title: "Recusar convite",
        confirm: "Recusar",
        description: `Recusar o convite de ${name} para ser Leitor Beta?`,
      };
    case "withdraw":
      return {
        title: "Retirar convite",
        confirm: "Retirar convite",
        description: `Retirar o convite enviado a ${name}?`,
      };
    case "remove":
      return {
        title: "Retirar Leitor Beta",
        confirm: "Retirar",
        description: `Retirar ${name} dos seus Leitores Beta?`,
      };
    case "leave":
      return {
        title: "Encerrar",
        confirm: "Encerrar",
        description: `Deixar de ser Leitor Beta de ${name}?`,
      };
    case "accept-request":
      return {
        title: "Aceitar pedido",
        confirm: "Aceitar",
        description: `${name} passa a ser seu Leitor Beta.`,
      };
    case "decline-request":
      return {
        title: "Recusar pedido",
        confirm: "Recusar",
        description: `Recusar o pedido de ${name} para ser seu Leitor Beta?`,
      };
    case "cancel-request":
      return {
        title: "Retirar pedido",
        confirm: "Retirar pedido",
        description: `Retirar o pedido enviado a ${name}?`,
      };
  }
}

export function BetaInviteConfirm({
  open,
  title,
  description,
  confirmLabel,
  pending,
  error,
  onConfirm,
  onOpenChange,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  pending: boolean;
  error?: string;
  onConfirm: () => void;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!pending) onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {error ? <p className="text-sm text-[#a63b2c]">{error}</p> : null}
        <DialogFooter>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            disabled={pending}
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-[#ded8c9] bg-white px-4 text-sm text-[#6a6356] transition hover:bg-[#f1ede3] disabled:opacity-60"
          >
            Voltar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={pending}
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#211f1c] px-4 text-sm font-medium text-white transition hover:bg-black disabled:opacity-60"
          >
            {pending ? "Aguarde…" : confirmLabel}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
