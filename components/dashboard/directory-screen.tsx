import Link from "next/link";
import { SectionFrame } from "@/components/dashboard/section-frame";
import type { DirectoryEntry } from "@/lib/directories/dal";

export function DirectoryScreen({
  kicker,
  title,
  subtitle,
  empty,
  entries,
}: {
  kicker: string;
  title: string;
  subtitle: string;
  empty: string;
  entries: DirectoryEntry[];
}) {
  return (
    <div className="px-4 py-6 md:px-0 md:py-0">
      <SectionFrame kicker={kicker} title={title} subtitle={subtitle}>
        {entries.length === 0 ? (
          <p className="rounded-3xl border border-white/50 bg-white/50 px-5 py-8 text-sm leading-relaxed text-ink/65 shadow-sm shadow-black/5 backdrop-blur-md">
            {empty}
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {entries.map((entry) => {
              const initial = entry.authorName.slice(0, 1).toUpperCase() || "A";
              return (
                <li key={entry.authorId}>
                  <Link
                    href={entry.href}
                    className="flex items-center gap-3 rounded-3xl border border-white/50 bg-white/50 p-4 shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white/80"
                  >
                    {entry.authorImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={entry.authorImage}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="size-12 shrink-0 rounded-full border border-white/60 object-cover shadow-sm shadow-black/5"
                      />
                    ) : (
                      <span className="flex size-12 shrink-0 items-center justify-center rounded-full border border-white/60 bg-white/70 text-lg font-medium text-ink shadow-sm shadow-black/5">
                        {initial}
                      </span>
                    )}
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-ink">
                        {entry.title}
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-ink/50">
                        {entry.authorName}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </SectionFrame>
    </div>
  );
}
