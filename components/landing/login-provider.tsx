"use client";

import {
  createContext,
  useContext,
  useState,
  type ReactNode,
} from "react";
import { XIcon } from "lucide-react";
import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Brand } from "@/components/landing/brand";
import { focusRing } from "@/components/landing/styles";

export type LoginIntent = "signin" | "start";

type LandingLoginContextValue = {
  openLogin: (intent?: LoginIntent) => void;
};

const LandingLoginContext = createContext<LandingLoginContextValue | null>(
  null,
);

export function useLandingLogin() {
  const value = useContext(LandingLoginContext);
  if (!value) {
    throw new Error("useLandingLogin deve ficar dentro de LandingLoginProvider.");
  }
  return value;
}

const copy: Record<LoginIntent, { title: string; description: string }> = {
  signin: {
    title: "Entrar",
    description: "Use sua conta Google para acessar seus documentos.",
  },
  start: {
    title: "Começar a escrever",
    description:
      "Crie seu estúdio com a conta Google. O plano inicial é gratuito e não pede cartão.",
  },
};

export function LandingLoginProvider({
  children,
  defaultOpen = false,
  callbackUrl = "/",
}: {
  children: ReactNode;
  defaultOpen?: boolean;
  callbackUrl?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const [intent, setIntent] = useState<LoginIntent>("signin");
  const text = copy[intent];

  function openLogin(next: LoginIntent = "signin") {
    setIntent(next);
    setOpen(true);
  }

  return (
    <LandingLoginContext.Provider value={{ openLogin }}>
      {children}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          showCloseButton={false}
          className="bg-landing-surface max-h-[calc(100dvh-2rem)] gap-6 overflow-y-auto p-8 text-landing-ink shadow-[0_24px_80px_-32px_rgba(34,32,30,0.45)] ring-landing-line/80 sm:max-w-md sm:rounded-3xl"
        >
          <DialogClose
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Fechar"
                className={`absolute top-3 right-3 text-landing-muted hover:bg-landing-surface-high hover:text-landing-ink ${focusRing}`}
              />
            }
          >
            <XIcon />
          </DialogClose>
          <DialogHeader className="gap-3 pr-8">
            <Brand linked={false} />
            <DialogTitle className="font-landing-display text-[1.75rem] leading-9 font-normal tracking-tight text-landing-primary">
              {text.title}
            </DialogTitle>
            <DialogDescription className="font-landing-display text-base leading-7 text-landing-muted">
              {text.description}
            </DialogDescription>
          </DialogHeader>
          <GoogleSignInButton
            callbackUrl={callbackUrl}
            className={`h-12 rounded-full border-landing-line bg-white font-landing-ui text-sm font-semibold text-landing-ink hover:bg-landing-surface-high ${focusRing}`}
          />
          <p className="text-center font-landing-ui text-[11px] leading-4 tracking-wide text-landing-outline">
            Plano gratuito para começar · Sem cartão de crédito · Seus textos
            continuam seus
          </p>
        </DialogContent>
      </Dialog>
    </LandingLoginContext.Provider>
  );
}

export function OpenLoginButton({
  intent = "signin",
  className,
  children,
  ...props
}: React.ComponentProps<"button"> & { intent?: LoginIntent }) {
  const { openLogin } = useLandingLogin();

  return (
    <button
      type="button"
      className={className}
      {...props}
      onClick={(event) => {
        props.onClick?.(event);
        if (!event.defaultPrevented) openLogin(intent);
      }}
    >
      {children}
    </button>
  );
}
