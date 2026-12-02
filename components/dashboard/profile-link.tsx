import Link from "next/link";
import { PenLine } from "lucide-react";
import { AuthorQuickButton } from "@/components/dashboard/author-quick-button";
import { authorProfileHref } from "@/lib/authors/paths";
import { cn } from "@/lib/utils";

export function AuthorMark({
  userId,
  tone = "default",
  className,
}: {
  userId?: string;
  tone?: "default" | "inverse";
  className?: string;
}) {
  if (userId) {
    return <AuthorQuickButton userId={userId} tone={tone} className={className} />;
  }

  return (
    <span
      className={cn(
        "inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-ink/10 text-current",
        className,
      )}
      title="Autor"
    >
      <PenLine className="size-3.5" strokeWidth={1.7} aria-hidden />
      <span className="sr-only">Autor</span>
    </span>
  );
}

export function ProfileLink({
  userId,
  name,
  image,
  author,
  size = "sm",
  className,
}: {
  userId: string;
  name: string;
  image: string | null;
  author: boolean;
  size?: "sm" | "md";
  className?: string;
}) {
  const dimension = size === "md" ? "size-10" : "size-7";
  const initial = name.slice(0, 1).toUpperCase() || "L";

  return (
    <span className={cn("inline-flex min-w-0 items-center gap-1.5", className)}>
    <Link
      href={authorProfileHref(userId)}
      aria-label={author ? `Perfil de ${name}, autor` : `Perfil de ${name}`}
      className="inline-flex min-w-0 items-center gap-2 rounded-full py-0.5 text-inherit transition hover:underline focus-visible:ring-2 focus-visible:ring-ink/20 focus-visible:outline-none"
    >
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={image}
          alt=""
          referrerPolicy="no-referrer"
          className={cn(dimension, "shrink-0 rounded-full object-cover")}
        />
      ) : (
        <span
          className={cn(
            dimension,
            "inline-flex shrink-0 items-center justify-center rounded-full bg-ink/10 text-[11px] font-medium text-ink",
          )}
        >
          {initial}
        </span>
      )}
      <span className="truncate text-sm font-medium">{name}</span>
    </Link>
    {author ? <AuthorMark userId={userId} /> : null}
    </span>
  );
}
