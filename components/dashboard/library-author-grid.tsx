import { BookOpen } from "lucide-react";
import type { LibraryAuthor } from "@/lib/dashboard/library";
import { cn } from "@/lib/utils";

export function AuthorGrid({
  id,
  heading,
  authors,
  featured = false,
  className,
}: {
  id?: string;
  heading: string;
  authors: LibraryAuthor[];
  featured?: boolean;
  className?: string;
}) {
  return (
    <section id={id} className={cn("scroll-mt-6", className)}>
      <p className="mb-3 text-[11px] font-medium tracking-[0.2em] text-ink/45 uppercase">
        {heading}
      </p>
      <ul
        className={cn(
          "grid gap-3",
          featured ? "sm:grid-cols-2" : "sm:grid-cols-2 xl:grid-cols-3",
        )}
      >
        {authors.map((author) => (
          <li key={author.name}>
            <article
              className={cn(
                "flex h-full flex-col rounded-3xl border p-5 shadow-sm shadow-black/5 backdrop-blur-md",
                featured
                  ? "border-ink/25 bg-white/80 ring-1 ring-ink/15"
                  : "border-white/50 bg-white/50",
              )}
            >
              <span className="text-[11px] font-medium tracking-[0.2em] text-ink/50 uppercase">
                {author.category}
              </span>
              <h2 className="mt-1.5 text-lg font-medium tracking-tight text-ink">
                {author.name}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-ink/70">
                {author.tags.slice(0, 3).join(" · ")}
              </p>
              <span className="mt-5">
                <span
                  className={cn(
                    "block h-1 w-10 rounded-full",
                    featured ? "bg-ink" : "bg-ink/20",
                  )}
                />
              </span>
            </article>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function EmptyShelf({ id }: { id?: string }) {
  return (
    <div
      id={id}
      className="flex scroll-mt-6 flex-col items-center justify-center rounded-3xl border border-white/50 bg-white/50 px-6 py-20 text-center shadow-sm shadow-black/5 backdrop-blur-md"
    >
      <BookOpen className="size-8 text-ink/35" strokeWidth={1.4} />
      <p className="mt-4 text-base font-medium text-ink">Estante ainda vazia</p>
      <p className="mt-1 max-w-sm text-sm leading-relaxed text-ink/65">
        Seus autores de cabeceira vão aparecer aqui assim que o onboarding for
        concluído.
      </p>
    </div>
  );
}
