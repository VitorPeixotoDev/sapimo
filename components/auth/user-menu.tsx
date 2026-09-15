import type { AuthUser } from "@/lib/auth/types";

export function UserMenu({ user }: { user: AuthUser }) {
  const label = user.name || user.email || "Conta";

  return (
    <div className="flex min-w-0 items-center gap-2">
      {user.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={user.image}
          alt=""
          referrerPolicy="no-referrer"
          className="size-8 shrink-0 rounded-full border border-white/60 object-cover shadow-sm shadow-black/5"
        />
      ) : (
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-white/60 bg-white/50 text-xs font-medium text-ink shadow-sm shadow-black/5">
          {label.slice(0, 1).toUpperCase()}
        </span>
      )}
      <span className="hidden max-w-40 truncate text-sm text-ink sm:inline">
        {label}
      </span>
    </div>
  );
}
