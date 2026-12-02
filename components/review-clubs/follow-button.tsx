"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import type { ReviewClubFollowRole } from "@/lib/review-clubs/types";
import { followReviewClub, unfollowReviewClub } from "@/src/actions/review-clubs";

export function ReviewClubFollowButton({
  slug,
  role,
}: {
  slug: string;
  role: ReviewClubFollowRole | null;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (role === "owner") return null;

  const following = role !== null;

  return (
    <div className="text-right">
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          setPending(true);
          setError(null);
          const action = following ? unfollowReviewClub(slug) : followReviewClub(slug);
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
        {pending ? <Loader2 className="size-4 animate-spin" /> : following ? "Deixar de seguir" : "Seguir"}
      </button>
      {error ? <p className="mt-2 text-xs text-red-700">{error}</p> : null}
    </div>
  );
}
