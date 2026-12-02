import Link from "next/link";
import { AuthorMark } from "@/components/dashboard/profile-link";
import { authorProfileHref } from "@/lib/authors/paths";
import { cn } from "@/lib/utils";

export function AuthorLink({
  authorId,
  name,
  image,
  size = "sm",
  tone = "light",
}: {
  authorId: string;
  name: string;
  image: string | null;
  size?: "sm" | "md";
  tone?: "light" | "cover";
}) {
  const onCover = tone === "cover";
  const dimension = size === "md" ? "size-11" : onCover ? "size-7" : "size-8";
  const initial = name.slice(0, 1).toUpperCase() || "A";

  return (
    <span
      className={cn(
        "flex min-w-0 items-center gap-1.5 rounded-full",
        onCover ? "-ml-0.5 py-0.5" : "py-0.5 pl-0.5",
      )}
    >
    <Link
      href={authorProfileHref(authorId)}
      aria-label={`Perfil de ${name}, autor`}
      className={cn(
        "group/author flex min-w-0 items-center gap-1.5 rounded-full transition",
        onCover ? "hover:bg-ink/25" : "hover:bg-white/50",
      )}
    >
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={image}
          alt=""
          referrerPolicy="no-referrer"
          className={cn(
            dimension,
            "shrink-0 rounded-full object-cover",
            onCover
              ? "border-2 border-white shadow-md shadow-black/40"
              : "border border-white/60 shadow-sm shadow-black/5",
          )}
        />
      ) : (
        <span
          className={cn(
            dimension,
            "flex shrink-0 items-center justify-center rounded-full text-xs font-medium",
            onCover
              ? "border-2 border-white bg-ink/80 text-paper shadow-md shadow-black/40"
              : "border border-white/60 bg-white/70 text-ink shadow-sm shadow-black/5",
          )}
        >
          {initial}
        </span>
      )}
      <span
        className={cn(
          "min-w-0 truncate text-xs font-medium group-hover/author:underline",
          onCover
            ? "text-paper [text-shadow:0_1px_2px_rgba(0,0,0,0.75)]"
            : "text-ink",
        )}
      >
        {name}
      </span>
    </Link>
    <AuthorMark userId={authorId} tone={onCover ? "inverse" : "default"} />
    </span>
  );
}
