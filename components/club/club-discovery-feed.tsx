"use client";

import { useState } from "react";
import { ClubPost } from "@/components/club/club-post";
import { ClubPostReel } from "@/components/club/club-post-reel";
import { authorProfileFromFeedHref } from "@/lib/authors/paths";
import type { DiscoveryClubPost } from "@/lib/club/types";
import { loadMoreDiscoveryPosts, loadMoreFollowedPosts } from "@/src/actions/club";

export function ClubDiscoveryFeed({
  viewerId,
  posts,
  hasMore,
  scope,
  empty,
  active = true,
  onOpenProfile,
}: {
  viewerId: string;
  posts: DiscoveryClubPost[];
  hasMore: boolean;
  scope: "following" | "discovery";
  empty: string;
  active?: boolean;
  onOpenProfile?: () => void;
}) {
  const [items, setItems] = useState(posts);
  const [more, setMore] = useState(hasMore);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openPostId, setOpenPostId] = useState<string | null>(null);
  const [trackedActive, setTrackedActive] = useState(active);

  if (trackedActive !== active) {
    setTrackedActive(active);
    if (!active) setOpenPostId(null);
  } else if (openPostId && !items.some((item) => item.post.id === openPostId)) {
    setOpenPostId(null);
  }

  async function loadMore() {
    const oldest = items.at(-1);
    if (!oldest) return;
    setPending(true);
    setError(null);
    const result =
      scope === "following"
        ? await loadMoreFollowedPosts(oldest.post.createdAt)
        : await loadMoreDiscoveryPosts(oldest.post.createdAt);
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setItems((current) => {
      const ids = new Set(current.map((item) => item.post.id));
      return [...current, ...result.posts.filter((item) => !ids.has(item.post.id))];
    });
    setMore(result.hasMore);
  }

  if (items.length === 0) {
    return (
      <p className="mx-4 mt-4 rounded-3xl border border-white/50 bg-white/50 px-5 py-8 text-sm leading-relaxed text-ink/65 shadow-sm shadow-black/5 backdrop-blur-md md:mx-0">
        {empty}
      </p>
    );
  }

  return (
    <div>
      <div className="md:flex md:flex-col md:gap-8">
        {items.map((item) => (
          <ClubPost
            key={item.post.id}
            post={item.post}
            authorId={item.authorId}
            authorName={item.authorName}
            authorImage={item.authorImage}
            authorHint={item.clubName}
            profileHref={authorProfileFromFeedHref(item.authorId)}
            onProfileNavigate={onOpenProfile}
            onFollowingChange={(authorId, following) =>
              setItems((current) =>
                current.map((entry) =>
                  entry.authorId === authorId ? { ...entry, following } : entry,
                ),
              )
            }
            viewerId={viewerId}
            isOwner={false}
            following={item.following}
            onOpenCover={setOpenPostId}
            onChange={(next) =>
              setItems((current) =>
                current.map((entry) =>
                  entry.post.id === next.id ? { ...entry, post: next } : entry,
                ),
              )
            }
            onDelete={(postId) =>
              setItems((current) => current.filter((entry) => entry.post.id !== postId))
            }
          />
        ))}
      </div>
      {error ? <p className="px-4 py-3 text-sm text-red-700 md:px-0">{error}</p> : null}
      {active && openPostId ? (
        <ClubPostReel
          entries={items.map((item) => ({
            post: item.post,
            authorId: item.authorId,
            authorName: item.authorName,
            authorImage: item.authorImage,
            profileHref: authorProfileFromFeedHref(item.authorId),
            authorHint: item.clubName,
            isOwner: false,
            following: item.following,
          }))}
          viewerId={viewerId}
          initialId={openPostId}
          closeLabel="Voltar para os clubes"
          centerPlainText
          onOpenProfile={onOpenProfile}
          onChange={(next) =>
            setItems((current) =>
              current.map((entry) =>
                entry.post.id === next.id ? { ...entry, post: next } : entry,
              ),
            )
          }
          onClose={() => setOpenPostId(null)}
        />
      ) : null}
      {more ? (
        <div className="px-4 py-4 md:px-0">
          <button
            type="button"
            onClick={() => void loadMore()}
            disabled={pending}
            className="text-sm font-medium text-ink/60 hover:text-ink disabled:opacity-50"
          >
            {pending ? "Carregando…" : "Postagens anteriores"}
          </button>
        </div>
      ) : null}
    </div>
  );
}
