"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { joinCommunity, leaveCommunity } from "@/src/actions/communities";

export function MembershipButton({
  slug,
  role,
}: {
  slug: string;
  role: "owner" | "moderator" | "member" | null;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (role === "owner") return null;

  const joined = role !== null;

  return (
    <div className="text-right">
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          setPending(true);
          setError(null);
          const action = joined ? leaveCommunity(slug) : joinCommunity(slug);
          void action.then((result) => {
            setPending(false);
            if (!result.ok) {
              setError(result.error);
              return;
            }
            router.refresh();
          });
        }}
        className="inline-flex h-11 items-center rounded-2xl bg-ink px-4 text-sm font-medium text-paper disabled:opacity-40"
      >
        {pending ? <Loader2 className="size-4 animate-spin" /> : joined ? "Sair" : "Participar"}
      </button>
      {error ? <p className="mt-2 text-xs text-red-700">{error}</p> : null}
    </div>
  );
}
