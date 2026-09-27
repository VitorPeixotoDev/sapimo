import { Bookmark, Eye, MessageCircle, Share2, Smile } from "lucide-react";
import type { AuthorPanelActivity, AuthorPanelComment } from "@/lib/dashboard/author-panel";
import { ProfileLink } from "@/components/dashboard/profile-link";
import { ValueHelp } from "@/components/dashboard/value-help";
import { cn } from "@/lib/utils";

const METRICS = [
  {
    key: "views",
    label: "Visualizações",
    icon: Eye,
    help: "Pessoas que abriram um texto em degustação. Cada pessoa conta uma vez em cada texto.",
  },
  {
    key: "shares",
    label: "Recomendações",
    icon: Share2,
    help: "Vezes em que alguém recomendou um texto em degustação.",
  },
  {
    key: "saves",
    label: "Estantes",
    icon: Bookmark,
    help: "Vezes em que alguém guardou um texto na própria estante.",
  },
  {
    key: "comments",
    label: "Comentários",
    icon: MessageCircle,
    help: "Comentários escritos nos textos em degustação.",
  },
  {
    key: "ratings",
    label: "Avaliações",
    icon: Smile,
    help: "Avaliações de satisfação deixadas nos textos em degustação.",
  },
] as const;

export function AuthorPanel({
  authorName,
  activity,
  comments,
}: {
  authorName: string;
  activity: AuthorPanelActivity;
  comments: AuthorPanelComment[];
}) {
  return (
    <div className="flex flex-col gap-8">
      <header>
        <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
          Presença
        </p>
        <h1 className="mt-2 text-2xl font-medium tracking-tight text-ink sm:text-[1.7rem]">
          Painel do Autor
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink/65">
          {authorName}, a leitura dos seus textos em degustação.
        </p>
      </header>

      <section aria-labelledby="painel-acoes">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
              Degustação
            </p>
            <h2 id="painel-acoes" className="mt-2 text-xl font-medium tracking-tight text-ink">
              Ações
            </h2>
          </div>
          <p className="text-xs text-ink/45">
            {formatCount(activity.texts)}{" "}
            {activity.texts === 1 ? "texto" : "textos"}
          </p>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
          <article className="col-span-2 flex flex-col justify-between rounded-[28px] border border-ink/15 bg-white/80 p-5 shadow-sm shadow-black/5 ring-1 ring-ink/10 lg:col-span-5 lg:flex-row lg:items-end">
            <div>
              <div className="flex items-center gap-1">
                <p className="text-[11px] font-medium tracking-[0.18em] text-ink/45 uppercase">
                  Soma
                </p>
                <ValueHelp
                  label="Soma"
                  text="A soma de visualizações, recomendações, estantes, comentários e avaliações."
                />
              </div>
              <p className="mt-2 text-4xl font-medium tracking-tight text-ink tabular-nums md:text-5xl">
                {formatCount(activity.total)}
              </p>
            </div>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink/60 lg:mt-0 lg:text-right">
              Visualizações, recomendações, estantes, comentários e avaliações.
            </p>
          </article>
          {METRICS.map((metric) => {
            const Icon = metric.icon;
            const value = activity[metric.key];
            return (
              <article
                key={metric.key}
                className={cn(
                  "rounded-3xl border border-white/60 bg-white/75 p-4 shadow-sm shadow-black/5",
                  metric.key === "ratings" && "col-span-2 lg:col-span-1",
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <Icon className="size-4 text-ink/45" strokeWidth={1.6} />
                  <ValueHelp label={metric.label} text={metric.help} />
                </div>
                <p className="mt-4 text-2xl font-medium tracking-tight text-ink tabular-nums">
                  {formatCount(value)}
                </p>
                <p className="mt-1 text-xs text-ink/55">{metric.label}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="painel-comentarios">
        <div className="flex items-end justify-between gap-4">
          <h2 id="painel-comentarios" className="text-xl font-medium tracking-tight text-ink">
            Comentários
          </h2>
          <p className="text-xs text-ink/45 tabular-nums">{formatCount(comments.length)}</p>
        </div>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink/65">
          Tudo o que escreveram sobre os trechos que você disponibilizou.
        </p>

        {comments.length === 0 ? (
          <div className="mt-4 rounded-[28px] border border-white/60 bg-white/75 px-5 py-8 shadow-sm shadow-black/5">
            <p className="text-sm font-medium text-ink">Nenhum comentário ainda</p>
            <p className="mt-1 text-sm leading-relaxed text-ink/60">
              Quando alguém comentar um texto em degustação, a nota aparece aqui.
            </p>
          </div>
        ) : (
          <ul className="mt-4 overflow-hidden rounded-[28px] border border-white/60 bg-white/75 shadow-sm shadow-black/5">
            {comments.map((comment, index) => (
              <li
                key={comment.id}
                className={cn("px-4 py-4 sm:px-5", index > 0 && "border-t border-ink/10")}
              >
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <ProfileLink
                        userId={comment.readerId}
                        name={comment.readerName}
                        image={comment.readerImage}
                        author={comment.author}
                      />
                      <time
                        dateTime={comment.createdAt}
                        className="shrink-0 text-[11px] text-ink/40"
                      >
                        {formatWhen(comment.createdAt)}
                      </time>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-ink/50">
                      {comment.bookTitle} · {comment.chapterTitle}
                    </p>
                    {comment.quote ? (
                      <p className="mt-3 border-l border-ink/15 pl-3 text-sm leading-relaxed text-ink/55">
                        {comment.quote}
                      </p>
                    ) : null}
                    <p className="mt-2 max-w-3xl text-sm leading-relaxed whitespace-pre-wrap text-ink">
                      {comment.body}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function formatCount(value: number) {
  return value.toLocaleString("pt-BR");
}

function formatWhen(iso: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "America/Sao_Paulo",
  }).format(new Date(iso));
}
