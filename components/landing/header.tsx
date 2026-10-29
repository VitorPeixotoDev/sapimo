"use client";

import { useEffect, useState } from "react";
import { Menu, User, X } from "lucide-react";
import { Brand } from "@/components/landing/brand";
import { OpenLoginButton } from "@/components/landing/login-provider";
import { focusRing, uiLabel } from "@/components/landing/styles";

const nav = [
  { href: "#ecossistema", id: "ecossistema", label: "O Ecossistema" },
  { href: "#estudio", id: "estudio", label: "Estúdio do Escritor" },
  { href: "#presenca", id: "presenca", label: "Presença do Autor" },
  { href: "#comunidade", id: "comunidade", label: "Comunidade" },
  { href: "#comecar", id: "comecar", label: "Planos" },
] as const;

export function LandingHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const nodes = nav
      .map((item) => document.getElementById(item.id))
      .filter((node): node is HTMLElement => node instanceof HTMLElement);

    if (nodes.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target.id) setActive(visible.target.id);
      },
      { rootMargin: "-20% 0px -55% 0px", threshold: [0.15, 0.4, 0.75] },
    );

    for (const node of nodes) observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <header
      id="topo"
      className={`fixed inset-x-0 top-0 z-50 backdrop-blur-xl ${
        menuOpen
          ? "bg-landing-surface shadow-md"
          : "bg-landing-surface/85 shadow-[0_1px_8px_rgba(0,0,0,0.04)]"
      }`}
    >
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-4 px-6 lg:px-12">
        <Brand />
        <nav className="hidden items-center gap-6 xl:flex" aria-label="Seções">
          {nav.map((item) => {
            const current = active === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                aria-current={current ? "page" : undefined}
                className={`${uiLabel} transition-colors ${focusRing} rounded-sm ${
                  current
                    ? "font-bold text-landing-primary"
                    : "text-landing-muted hover:text-landing-ink"
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>
        <div className="flex items-center gap-2 sm:gap-3">
          <OpenLoginButton
            className={`${uiLabel} ${focusRing} hidden rounded-full px-4 py-2 text-landing-ink transition-colors hover:text-landing-primary sm:inline-flex`}
          >
            Entrar
          </OpenLoginButton>
          <OpenLoginButton
            intent="start"
            className={`${uiLabel} ${focusRing} inline-flex items-center justify-center rounded-full bg-landing-primary px-4 py-2 text-landing-on-primary shadow-[0_2px_8px_-2px_rgba(34,32,30,0.12)] transition-colors hover:bg-landing-primary-container sm:px-6`}
          >
            <span className="sm:hidden">Escrever</span>
            <span className="hidden sm:inline">Começar a Escrever</span>
          </OpenLoginButton>
          <OpenLoginButton
            aria-label="Entrar"
            className={`${focusRing} grid size-8 place-items-center rounded-full bg-landing-primary text-landing-on-primary`}
          >
            <User className="size-[18px]" />
          </OpenLoginButton>
          <button
            type="button"
            className={`${focusRing} grid size-9 place-items-center rounded-full text-landing-ink xl:hidden`}
            aria-expanded={menuOpen}
            aria-controls="menu-landing"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            <span className="sr-only">
              {menuOpen ? "Fechar menu" : "Abrir menu"}
            </span>
          </button>
        </div>
      </div>
      {menuOpen ? (
        <nav
          id="menu-landing"
          aria-label="Seções"
          className="border-t border-landing-line/70 bg-landing-surface px-6 py-3 xl:hidden"
        >
          {nav.map((item) => (
            <a
              key={item.id}
              href={item.href}
              onClick={closeMenu}
              className={`${uiLabel} ${focusRing} block rounded-xl px-3 py-3 text-landing-muted hover:bg-landing-surface-high hover:text-landing-ink`}
            >
              {item.label}
            </a>
          ))}
        </nav>
      ) : null}
    </header>
  );
}
