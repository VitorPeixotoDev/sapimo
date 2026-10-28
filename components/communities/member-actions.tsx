"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { removeMember, setMemberRole } from "@/src/actions/communities";
import type { CommunityMemberRole } from "@/lib/communities/types";

export function MemberActions({
  slug,
  userId,
  role,
}: {
  slug: string;
  userId: string;
  role: CommunityMemberRole;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function run(action: Promise<{ ok: true } | { ok: false; error: string }>) {
    setPending(true);
    setError(null);
    void action.then((result) => {
      setPending(false);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          run(setMemberRole(slug, userId, role === "moderator" ? "member" : "moderator"))
        }
        className="rounded-full border border-ink/10 bg-white/80 px-3 py-1 text-xs text-ink disabled:opacity-40"
      >
        {pending ? (
          <Loader2 className="size-3 animate-spin" />
        ) : role === "moderator" ? (
          "Remover moderação"
        ) : (
          "Tornar moderador"
        )}
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() => run(removeMember(slug, userId))}
        className="rounded-full px-3 py-1 text-xs text-red-700 disabled:opacity-40"
      >
        Remover
      </button>
      {error ? <p className="w-full text-xs text-red-700">{error}</p> : null}
    </div>
  );
}
