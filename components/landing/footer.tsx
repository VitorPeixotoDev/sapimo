"use client";

import { useState } from "react";
import { Brand } from "@/components/landing/brand";
import { focusRing, kicker, meta } from "@/components/landing/styles";

const platform = [
  { href: "#estudio", label: "Estúdio de Escrita" },
  { href: "#estudio", label: "Trama & Fichas" },
  { href: "#presenca", label: "Páginas de Autor" },
  { href: "#comunidade", label: "Clube de Leitores" },
  { href: "#comecar", label: "Assinaturas" },
];

const resources = [
  { href: "#ecossistema", label: "Nosso Manifesto" },
  { href: "#presenca", label: "Guia de Publicação" },
  { href: "#comunidade", label: "Salão dos Autores" },
  { href: "#comecar", label: "Proteção de Direitos" },
];

const legal = [
  { href: "#topo", label: "Privacidade do Manuscrito" },
  { href: "#topo", label: "Termos de Uso" },
  { href: "#topo", label: "Acessibilidade" },
];

export function LandingFooter() {
  const [subscribed, setSubscribed] = useState(false);

  return (
    <footer className="w-full bg-landing-surface-low pt-10 pb-10 text-landing-muted shadow-[0_1px_8px_rgba(0,0,0,0.03)]">
      <div className="mx-auto max-w-7xl px-6 lg:px-12">
        <div className="grid grid-cols-1 gap-10 pb-10 md:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2 lg:pr-6">
            <div className="mb-4">
              <Brand />
            </div>
            <p className="font-landing-display mb-6 max-w-md text-base leading-[26px]">
              O santuário editorial para mentes que escrevem e corações que
              leem. Unindo a dignidade da tipografia clássica com a ergonomia
              de ferramentas literárias modernas.
            </p>
            <div className="flex items-center gap-2">
              <span className="size-2 rounded-full bg-landing-secondary" />
              <span className={`${kicker} text-landing-muted`}>
                Manuscritos vivos · Leituras intencionais
              </span>
            </div>
          </div>
          <FooterColumn title="Plataforma" links={platform} />
          <FooterColumn title="Recursos Literários" links={resources} />
          <div>
            <h2 className={`${kicker} mb-4 text-landing-primary`}>
              A Gazeta da Sapimo
            </h2>
            <p className="font-landing-ui mb-4 text-sm leading-5">
              Ensaios curtos sobre a arte da prosa, ritmo de escrita e
              novidades da plataforma.
            </p>
            {subscribed ? (
              <p className="font-landing-display text-base leading-7 text-landing-ink">
                A Gazeta ainda não circula, então este e-mail não foi guardado.
                O primeiro número ainda está no prelo.
              </p>
            ) : (
              <form
                className="flex flex-col gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  setSubscribed(true);
                }}
              >
                <div className="flex items-center rounded-lg bg-landing-surface-container p-1">
                  <label className="sr-only" htmlFor="gazeta-email">
                    Seu melhor e-mail literário
                  </label>
                  <input
                    id="gazeta-email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="Seu melhor e-mail literário"
                    className="font-landing-ui w-full bg-transparent px-2 py-1.5 text-sm text-landing-ink outline-none placeholder:text-landing-outline"
                  />
                  <button
                    type="submit"
                    className={`${meta} ${focusRing} rounded bg-landing-primary px-4 py-2 font-semibold text-landing-on-primary transition-colors hover:bg-landing-primary-container`}
                  >
                    Assinar
                  </button>
                </div>
                <span className={`${meta} text-landing-outline`}>
                  Sem ruído. Apenas literatura mensal.
                </span>
              </form>
            )}
          </div>
        </div>
        <div className="flex flex-col items-center justify-between gap-4 border-t border-landing-line/70 pt-6 font-landing-ui text-[11px] leading-4 tracking-wide text-landing-muted sm:flex-row">
          <p>
            © {new Date().getFullYear()} Sapimo Livros & Criação. Todos os
            direitos reservados aos autores.
          </p>
          <div className="flex items-center gap-6">
            {legal.map((item) => (
              <a
                key={item.label}
                href={item.href}
                className={`${focusRing} rounded-sm transition-colors hover:text-landing-primary`}
              >
                {item.label}
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: { href: string; label: string }[];
}) {
  return (
    <div>
      <h2 className={`${kicker} mb-4 text-landing-primary`}>{title}</h2>
      <ul className="space-y-2">
        {links.map((item) => (
          <li key={item.label}>
            <a
              href={item.href}
              className={`${focusRing} font-landing-ui rounded-sm text-sm leading-5 transition-colors hover:text-landing-primary`}
            >
              {item.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
