"use client";

import { useEffect, useState, type ReactNode } from "react";
import { BookOpenText } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { suggestWord } from "@/lib/spellcheck/spellcheck-client";
import type { LexiconResponse } from "@/lib/lexicon/types";

type LexiconDialogProps = {
  word: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onReplace: (next: string) => void;
  onIgnore: (word: string) => void;
};

export function LexiconDialog({
  word,
  open,
  onOpenChange,
  onReplace,
  onIgnore,
}: LexiconDialogProps) {
  const [lexicon, setLexicon] = useState<LexiconResponse | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !word) return;

    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setLexicon(null);
    setSuggestions([]);

    void Promise.all([
      fetch(`/api/lexicon?q=${encodeURIComponent(word)}`, { signal: controller.signal })
        .then(async (response) => {
          if (!response.ok) {
            throw new Error("Não foi possível consultar os dicionários.");
          }
          return (await response.json()) as LexiconResponse;
        }),
      suggestWord(word).catch(() => [] as string[]),
    ])
      .then(([result, hunspell]) => {
        setLexicon(result);
        setSuggestions(hunspell);
      })
      .catch((caught: unknown) => {
        if (controller.signal.aborted) return;
        setError(caught instanceof Error ? caught.message : "Falha na consulta.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [open, word]);

  const dalp = lexicon?.dalp;
  const wiktionary = lexicon?.wiktionary;
  const wordnet = lexicon?.wordnet;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-h-[80vh] overflow-y-auto sm:max-w-lg"
        showCloseButton
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BookOpenText className="size-4" />
            {word || "Consulta lexical"}
          </DialogTitle>
          <DialogDescription>
            Hunspell PT-BR, Dicionário Aberto, OpenWordnet-PT e Wikcionário.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <p className="text-muted-foreground text-sm">A consultar fontes…</p>
        ) : null}

        {error ? <p className="text-destructive text-sm">{error}</p> : null}

        {!loading && !error ? (
          <div className="flex flex-col gap-5">
            <Section title="Ortografia (Hunspell PT-BR)">
              {suggestions.length > 0 ? (
                <ChipList values={suggestions} onSelect={onReplace} />
              ) : (
                <p className="text-muted-foreground text-sm">
                  Sem sugestões de correção para esta forma.
                </p>
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-2 w-fit"
                onClick={() => onIgnore(word)}
              >
                Ignorar palavra
              </Button>
            </Section>

            <Section title="Dicionário Aberto">
              {!dalp?.ok ? (
                <p className="text-muted-foreground text-sm">
                  {dalp?.error ?? "Fonte indisponível."}
                </p>
              ) : dalp.data && dalp.data.length > 0 ? (
                dalp.data.map((sense, index) => (
                  <div key={index} className="space-y-1">
                    {sense.grammar ? (
                      <p className="text-muted-foreground text-xs italic">{sense.grammar}</p>
                    ) : null}
                    <ul className="list-disc space-y-1 pl-4">
                      {sense.definitions.map((definition) => (
                        <li key={definition}>{definition}</li>
                      ))}
                    </ul>
                    {sense.etymology ? (
                      <p className="text-muted-foreground text-xs">{sense.etymology}</p>
                    ) : null}
                  </div>
                ))
              ) : (
                <p className="text-muted-foreground text-sm">Nenhum verbete encontrado.</p>
              )}
              <SourceNote>
                Baseado no dicionário de Cândido de Figueiredo (1913). Grafia e sentidos
                podem ser históricos.
              </SourceNote>
            </Section>

            <Section title="Tesauro (OpenWordnet-PT)">
              {!wordnet?.ok ? (
                <p className="text-muted-foreground text-sm">
                  {wordnet?.error ?? "Fonte indisponível."}
                </p>
              ) : wordnet.data && wordnet.data.length > 0 ? (
                wordnet.data.map((synset) => (
                  <div key={synset.id} className="space-y-1">
                    <p className="text-muted-foreground text-xs uppercase">{synset.pos}</p>
                    <ChipList values={synset.synonyms} onSelect={onReplace} />
                  </div>
                ))
              ) : (
                <p className="text-muted-foreground text-sm">Sem sinónimos neste recurso.</p>
              )}
              <SourceNote>
                OpenWordnet-PT / OMW, licença CC BY-SA. WordNet.PT (CLUL) não está
                disponível de forma aberta.
              </SourceNote>
            </Section>

            <Section title="Wikcionário">
              {!wiktionary?.ok ? (
                <p className="text-muted-foreground text-sm">
                  {wiktionary?.error ?? "Fonte indisponível."}
                </p>
              ) : wiktionary.data && wiktionary.data.length > 0 ? (
                wiktionary.data.map((sense) => (
                  <div key={sense.pos} className="space-y-1">
                    <p className="text-muted-foreground text-xs uppercase">{sense.pos}</p>
                    <ul className="list-disc space-y-1 pl-4">
                      {sense.definitions.map((definition) => (
                        <li key={definition}>{definition}</li>
                      ))}
                    </ul>
                  </div>
                ))
              ) : (
                <p className="text-muted-foreground text-sm">Nenhuma definição encontrada.</p>
              )}
              <SourceNote>
                Conteúdo do Wikcionário em português, CC BY-SA 4.0, Fundação Wikimedia.
              </SourceNote>
            </Section>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-2">
      <h3 className="text-sm font-medium">{title}</h3>
      {children}
    </section>
  );
}

function ChipList({
  values,
  onSelect,
}: {
  values: string[];
  onSelect: (value: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {values.map((value) => (
        <button
          key={value}
          type="button"
          onClick={() => onSelect(value)}
          className="rounded-full border border-border bg-muted/60 px-2.5 py-1 text-xs hover:bg-muted"
        >
          {value}
        </button>
      ))}
    </div>
  );
}

function SourceNote({ children }: { children: ReactNode }) {
  return <p className="text-muted-foreground pt-1 text-[11px] leading-relaxed">{children}</p>;
}
