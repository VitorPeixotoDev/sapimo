"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ImagePlus, Loader2, X } from "lucide-react";
import { compressSiteImage } from "@/lib/author-site/compress-site-image";
import { ClubBanner, type ClubBannerState } from "@/components/club/club-banner";
import { ClubPost, PostCharacterCount } from "@/components/club/club-post";
import { ClubPostReel } from "@/components/club/club-post-reel";
import { BackToTop } from "@/components/communities/back-to-top";
import { authorProfileHref } from "@/lib/authors/paths";
import { CLUB_POST_MAX } from "@/lib/club/limits";
import type { ClubPageData, ClubPostView } from "@/lib/club/types";
import { followersLabel } from "@/lib/club/text";
import {
  createAuthorClub,
  followAuthorClub,
  loadMoreClubPosts,
  publishClubPost,
  renameAuthorClub,
} from "@/src/actions/club";
import { cn } from "@/lib/utils";

export function ClubScreen({
  viewerId,
  defaultName,
  data,
}: {
  viewerId: string;
  defaultName: string;
  data: ClubPageData;
}) {
  const stamp = useMemo(() => timelineStamp(data), [data]);
  const [posts, setPosts] = useState(data.posts);
  const [hasMore, setHasMore] = useState(data.hasMore);
  const [clubName, setClubName] = useState(data.club?.name ?? null);
  const [banner, setBanner] = useState<ClubBannerState>(() => bannerFrom(data));
  const [following, setFollowing] = useState(data.following);
  const [followerCount, setFollowerCount] = useState(data.followerCount);
  const [body, setBody] = useState("");
  const [cover, setCover] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [openPostId, setOpenPostId] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    setPosts((current) => {
      const freshIds = new Set(data.posts.map((post) => post.id));
      const extras = current.filter((post) => !freshIds.has(post.id));
      return [...data.posts, ...extras];
    });
    setClubName(data.club?.name ?? null);
    setBanner(bannerFrom(data));
    setFollowing(data.following);
    setFollowerCount(data.followerCount);
  }, [stamp, data.club?.name, data.following, data.followerCount, data.posts, data]);

  function updatePost(next: ClubPostView) {
    setPosts((current) => current.map((post) => (post.id === next.id ? next : post)));
  }

  async function publish() {
    setPending("publish");
    setError(null);
    const result = await publishClubPost(body, cover);
    setPending(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setPosts((current) => [result.post, ...current.filter((post) => post.id !== result.post.id)]);
    setBody("");
    setCover(null);
    setComposerOpen(false);
  }

  async function loadMore() {
    const oldest = posts.at(-1);
    if (!oldest) return;
    setPending("more");
    const result = await loadMoreClubPosts(data.authorId, oldest.createdAt);
    setPending(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setPosts((current) => {
      const ids = new Set(current.map((post) => post.id));
      return [...current, ...result.posts.filter((post) => !ids.has(post.id))];
    });
    setHasMore(result.hasMore);
  }

  const feed = (
    <ClubFeed
      data={data}
      viewerId={viewerId}
      clubName={clubName}
      posts={posts}
      hasMore={hasMore}
      following={following}
      followerCount={followerCount}
      body={body}
      cover={cover}
      error={error}
      pending={pending}
      composerOpen={composerOpen}
      onBody={setBody}
      onCover={setCover}
      onError={setError}
      onOpenComposer={setComposerOpen}
      onPublish={() => void publish()}
      onLoadMore={() => void loadMore()}
      onOpenPost={setOpenPostId}
      onUpdatePost={updatePost}
      onDeletePost={(postId) =>
        setPosts((current) => current.filter((post) => post.id !== postId))
      }
      onRename={setClubName}
      onFollow={(nextFollowing, nextCount) => {
        setFollowing(nextFollowing);
        setFollowerCount(nextCount);
      }}
    />
  );

  function goBack() {
    if (window.history.length > 1) {
      router.back();
      return;
    }
    router.push(authorProfileHref(data.authorId));
  }

  return (
    <div className={cn("mx-auto w-full max-w-2xl", !data.club && "px-4 py-6 md:px-0 md:py-0")}>
      {data.club ? (
        <>
          <div className="sticky top-[calc(max(0.75rem,env(safe-area-inset-top))+3.5rem)] z-30 md:static md:top-auto">
        <button
          type="button"
          onClick={goBack}
          aria-label="Voltar"
          className="m-3 inline-flex size-11 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-md md:m-0 md:mb-4 md:size-auto md:h-11 md:gap-1.5 md:bg-transparent md:px-0 md:text-sm md:text-ink/55 md:backdrop-blur-none md:hover:text-ink"
        >
              <ArrowLeft className="size-5" />
              <span className="hidden md:inline">Voltar</span>
            </button>
          </div>
          <ClubBanner
            authorId={data.authorId}
            isOwner={data.isOwner}
            caption={banner.caption}
            hasCover={banner.hasCover}
            coverUpdatedAt={banner.coverUpdatedAt}
            onSaved={setBanner}
          />
          {feed}
          <BackToTop />
          {openPostId ? (
            <ClubPostReel
              entries={posts.map((post) => ({
                post,
                authorId: data.authorId,
                authorName: data.authorName,
                authorImage: data.authorImage,
                isOwner: data.isOwner,
                following,
              }))}
              viewerId={viewerId}
              initialId={openPostId}
              onChange={updatePost}
              onClose={() => setOpenPostId(null)}
            />
          ) : null}
        </>
      ) : (
        <CreateClub defaultName={defaultName} />
      )}
    </div>
  );
}

function ClubFeed({
  data,
  viewerId,
  clubName,
  posts,
  hasMore,
  following,
  followerCount,
  body,
  cover,
  error,
  pending,
  composerOpen,
  onBody,
  onCover,
  onError,
  onOpenComposer,
  onPublish,
  onLoadMore,
  onOpenPost,
  onUpdatePost,
  onDeletePost,
  onRename,
  onFollow,
}: {
  data: ClubPageData;
  viewerId: string;
  clubName: string | null;
  posts: ClubPostView[];
  hasMore: boolean;
  following: boolean;
  followerCount: number;
  body: string;
  cover: string | null;
  error: string | null;
  pending: string | null;
  composerOpen: boolean;
  onBody: (value: string) => void;
  onCover: (value: string | null) => void;
  onError: (value: string | null) => void;
  onOpenComposer: (open: boolean) => void;
  onPublish: () => void;
  onLoadMore: () => void;
  onOpenPost: (postId: string) => void;
  onUpdatePost: (post: ClubPostView) => void;
  onDeletePost: (postId: string) => void;
  onRename: (name: string) => void;
  onFollow: (following: boolean, followerCount: number) => void;
}) {
  return (
    <>
      <ClubHeading
        variant="feed"
        name={clubName ?? "Clube"}
        authorName={data.authorName}
        authorImage={data.authorImage}
        followerCount={followerCount}
        isOwner={data.isOwner}
        following={following}
        onRename={onRename}
        onFollow={onFollow}
        authorId={data.authorId}
      />
      <div className="md:hidden">
        {data.canPublish ? (
          <FeedComposer
            open={composerOpen}
            body={body}
            cover={cover}
            pending={pending === "publish"}
            authorName={data.authorName}
            authorImage={data.authorImage}
            onOpen={() => onOpenComposer(true)}
            onBody={onBody}
            onCover={onCover}
            onError={onError}
            onPublish={onPublish}
            onClose={() => onOpenComposer(false)}
          />
        ) : null}
      </div>
      <div className="hidden md:block">
        <ClubHeading
          variant="blog"
          name={clubName ?? "Clube"}
          authorName={data.authorName}
          authorImage={data.authorImage}
          followerCount={followerCount}
          isOwner={data.isOwner}
          following={following}
          onRename={onRename}
          onFollow={onFollow}
          authorId={data.authorId}
        />
        {data.canPublish ? (
          <BlogComposer
            body={body}
            cover={cover}
            pending={pending === "publish"}
            onBody={onBody}
            onCover={onCover}
            onError={onError}
            onPublish={onPublish}
          />
        ) : null}
      </div>
      {posts.length === 0 ? (
        <p className="px-4 py-8 text-sm text-ink/55 md:px-0">Nenhuma postagem ainda.</p>
      ) : (
        <div className="md:mt-8 md:flex md:flex-col md:gap-8">
          {posts.map((post) => (
            <ClubPost
              key={post.id}
              post={post}
              authorId={data.authorId}
              authorName={data.authorName}
              authorImage={data.authorImage}
              profileBackHref={authorProfileHref(data.authorId)}
              viewerId={viewerId}
              isOwner={data.isOwner}
              following={following}
              onChange={onUpdatePost}
              onDelete={onDeletePost}
              onOpenCover={onOpenPost}
            />
          ))}
        </div>
      )}
      {error ? <p className="px-4 py-3 text-sm text-red-700 md:px-0">{error}</p> : null}
      {hasMore ? (
        <div className="px-4 py-4 md:px-0">
          <button
            type="button"
            onClick={onLoadMore}
            disabled={pending === "more"}
            className="text-sm font-medium text-ink/60 hover:text-ink disabled:opacity-50"
          >
            {pending === "more" ? "Carregando…" : "Postagens anteriores"}
          </button>
        </div>
      ) : null}
    </>
  );
}

function ClubHeading({
  variant,
  name,
  authorName,
  authorImage,
  followerCount,
  isOwner,
  following,
  authorId,
  onRename,
  onFollow,
}: {
  variant: "feed" | "blog";
  name: string;
  authorName: string;
  authorImage: string | null;
  followerCount: number;
  isOwner: boolean;
  following: boolean;
  authorId: string;
  onRename: (name: string) => void;
  onFollow: (following: boolean, followerCount: number) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const feed = variant === "feed";

  async function saveName() {
    setPending(true);
    setError(null);
    const result = await renameAuthorClub(draft);
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onRename(result.name);
    setEditing(false);
  }

  async function toggleFollow() {
    setPending(true);
    setError(null);
    const result = await followAuthorClub(authorId, !following);
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onFollow(result.following, result.followerCount);
  }

  if (feed) {
    return (
      <div className="border-b border-ink/10 px-4 py-4 md:hidden">
        <div className="flex items-center gap-3">
          <PersonImage name={authorName} image={authorImage} />
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-medium text-ink">{name}</h1>
            <p className="truncate text-sm text-ink/55">
              {authorName} · {followersLabel(followerCount)}
            </p>
          </div>
          {!isOwner ? (
            <FollowButton following={following} pending={pending} onClick={() => void toggleFollow()} />
          ) : (
            <button
              type="button"
              onClick={() => {
                setDraft(name);
                setEditing(true);
              }}
              className="shrink-0 text-xs text-ink/50"
            >
              Editar nome
            </button>
          )}
        </div>
        {editing ? (
          <form
            className="mt-3 flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              void saveName();
            }}
          >
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              maxLength={80}
              className="h-11 min-w-0 flex-1 rounded-2xl border border-ink/15 bg-white/80 px-3 text-ink outline-none"
            />
            <button
              type="submit"
              disabled={pending}
              className="h-11 rounded-2xl bg-ink px-4 text-sm font-medium text-paper disabled:opacity-50"
            >
              Salvar
            </button>
          </form>
        ) : null}
        {error ? <p className="mt-2 text-sm text-red-700">{error}</p> : null}
      </div>
    );
  }

  return (
    <header className="hidden md:block">
      <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
        Presença
      </p>
      {editing ? (
        <form
          className="mt-3 flex flex-wrap items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            void saveName();
          }}
        >
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            maxLength={80}
            className="h-12 min-w-0 flex-1 rounded-2xl border border-ink/15 bg-white/80 px-4 text-2xl font-medium text-ink outline-none"
          />
          <button
            type="submit"
            disabled={pending}
            className="h-12 rounded-2xl bg-ink px-4 text-sm font-medium text-paper disabled:opacity-50"
          >
            Salvar
          </button>
        </form>
      ) : (
        <div className="mt-2 flex items-end justify-between gap-4">
          <h1 className="text-4xl font-medium tracking-tight text-ink">{name}</h1>
          {isOwner ? (
            <button
              type="button"
              onClick={() => {
                setDraft(name);
                setEditing(true);
              }}
              className="mb-1 text-sm text-ink/50 hover:text-ink"
            >
              Editar nome
            </button>
          ) : (
            <FollowButton following={following} pending={pending} onClick={() => void toggleFollow()} />
          )}
        </div>
      )}
      <p className="mt-3 text-sm text-ink/60">
        {authorName} · {followersLabel(followerCount)}
      </p>
      {error ? <p className="mt-2 text-sm text-red-700">{error}</p> : null}
    </header>
  );
}

function BlogComposer({
  body,
  cover,
  pending,
  onBody,
  onCover,
  onError,
  onPublish,
}: {
  body: string;
  cover: string | null;
  pending: boolean;
  onBody: (value: string) => void;
  onCover: (value: string | null) => void;
  onError: (value: string | null) => void;
  onPublish: () => void;
}) {
  return (
    <form
      className="mt-8 rounded-[28px] border border-white/60 bg-white/75 p-6 shadow-sm shadow-black/5"
      onSubmit={(event) => {
        event.preventDefault();
        onPublish();
      }}
    >
      <p className="text-[11px] font-medium tracking-[0.18em] text-ink/45 uppercase">
        Nova postagem
      </p>
      <textarea
        value={body}
        onChange={(event) => onBody(event.target.value)}
        rows={6}
        maxLength={CLUB_POST_MAX}
        placeholder="Escreva para o clube"
        className="mt-4 w-full resize-y bg-transparent text-[17px] leading-8 text-ink outline-none placeholder:text-ink/35"
      />
      <CoverPicker cover={cover} onCover={onCover} onError={onError} />
      <div className="mt-4 flex items-center justify-end gap-3">
        <PostCharacterCount value={body} />
        <button
          type="submit"
          disabled={pending || body.trim().length < 1 || body.length > CLUB_POST_MAX}
          className="inline-flex h-11 items-center rounded-2xl bg-ink px-5 text-sm font-medium text-paper disabled:opacity-40"
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : "Publicar"}
        </button>
      </div>
    </form>
  );
}

function FeedComposer({
  open,
  body,
  cover,
  pending,
  authorName,
  authorImage,
  onOpen,
  onBody,
  onCover,
  onError,
  onPublish,
  onClose,
}: {
  open: boolean;
  body: string;
  cover: string | null;
  pending: boolean;
  authorName: string;
  authorImage: string | null;
  onOpen: () => void;
  onBody: (value: string) => void;
  onCover: (value: string | null) => void;
  onError: (value: string | null) => void;
  onPublish: () => void;
  onClose: () => void;
}) {
  if (!open) {
    return (
      <button
        type="button"
        onClick={onOpen}
        className="flex w-full items-center gap-3 border-b border-ink/10 px-4 py-3 text-left"
      >
        <PersonImage name={authorName} image={authorImage} />
        <span className="text-[15px] text-ink/40">O que você quer publicar?</span>
      </button>
    );
  }

  return (
    <form
      className="border-b border-ink/10 px-4 py-3"
      onSubmit={(event) => {
        event.preventDefault();
        onPublish();
      }}
    >
      <div className="flex gap-3">
        <PersonImage name={authorName} image={authorImage} />
        <textarea
          value={body}
          onChange={(event) => onBody(event.target.value)}
          rows={4}
          maxLength={CLUB_POST_MAX}
          autoFocus
          placeholder="O que você quer publicar?"
          className="min-w-0 flex-1 resize-y bg-transparent text-[15px] leading-6 text-ink outline-none placeholder:text-ink/35"
        />
      </div>
      <CoverPicker cover={cover} onCover={onCover} onError={onError} />
      <div className="mt-3 flex items-center justify-end gap-3">
        <PostCharacterCount value={body} />
        <button type="button" onClick={onClose} className="px-3 text-sm text-ink/55">
          Cancelar
        </button>
        <button
          type="submit"
          disabled={pending || body.trim().length < 1 || body.length > CLUB_POST_MAX}
          className="inline-flex h-9 items-center rounded-full bg-ink px-4 text-sm font-medium text-paper disabled:opacity-40"
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : "Publicar"}
        </button>
      </div>
    </form>
  );
}

function CoverPicker({
  cover,
  onCover,
  onError,
}: {
  cover: string | null;
  onCover: (value: string | null) => void;
  onError: (value: string | null) => void;
}) {
  return (
    <div className="mt-3">
      {cover ? (
        <div className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={cover} alt="" className="max-h-56 w-full rounded-2xl object-cover" />
          <button
            type="button"
            aria-label="Remover capa"
            onClick={() => onCover(null)}
            className="absolute top-2 right-2 inline-flex size-8 items-center justify-center rounded-full bg-white/90 text-ink"
          >
            <X className="size-4" />
          </button>
        </div>
      ) : null}
      <label className="mt-2 inline-flex cursor-pointer items-center gap-2 text-sm text-ink/60">
        <ImagePlus className="size-4" />
        Imagem de capa
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (!file) return;
            void compressSiteImage(file, "cover")
              .then(onCover)
              .catch((caught: unknown) => {
                onError(
                  caught instanceof Error
                    ? caught.message
                    : "Não foi possível usar esta imagem.",
                );
              });
          }}
        />
      </label>
    </div>
  );
}

function CreateClub({ defaultName }: { defaultName: string }) {
  const router = useRouter();
  const [name, setName] = useState(defaultName);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <form
      className="rounded-[28px] border border-white/60 bg-white/75 p-6 shadow-sm shadow-black/5"
      onSubmit={(event) => {
        event.preventDefault();
        setPending(true);
        setError(null);
        void createAuthorClub(name).then((result) => {
          setPending(false);
          if (!result.ok) setError(result.error);
          else router.refresh();
        });
      }}
    >
      <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
        Presença
      </p>
      <h1 className="mt-2 text-2xl font-medium tracking-tight text-ink">Criar clube</h1>
      <p className="mt-2 text-sm leading-relaxed text-ink/65">
        O nome começa como Clube e o seu nome. Você pode trocá-lo antes de criar.
      </p>
      <label className="mt-6 block text-sm font-medium text-ink" htmlFor="club-name">
        Nome do clube
      </label>
      <input
        id="club-name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        maxLength={80}
        className="mt-2 h-12 w-full rounded-2xl border border-ink/15 bg-white/80 px-4 text-ink outline-none"
      />
      {error ? <p className="mt-3 text-sm text-red-700">{error}</p> : null}
      <button
        type="submit"
        disabled={pending || name.trim().length < 2}
        className="mt-5 inline-flex h-12 items-center rounded-2xl bg-ink px-5 text-sm font-medium text-paper disabled:opacity-40"
      >
        {pending ? <Loader2 className="size-4 animate-spin" /> : "Criar clube"}
      </button>
    </form>
  );
}

function FollowButton({
  following,
  pending,
  onClick,
}: {
  following: boolean;
  pending: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      className={cn(
        "inline-flex h-9 shrink-0 items-center rounded-full px-4 text-sm font-medium disabled:opacity-50",
        following ? "bg-ink/10 text-ink" : "bg-ink text-paper",
      )}
    >
      {following ? "Seguindo" : "Seguir"}
    </button>
  );
}

function PersonImage({ name, image }: { name: string; image: string | null }) {
  if (image) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={image} alt="" referrerPolicy="no-referrer" className="size-10 shrink-0 rounded-full object-cover" />
    );
  }
  return (
    <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-ink/10 text-sm font-medium text-ink">
      {name.slice(0, 1).toUpperCase() || "A"}
    </span>
  );
}

function bannerFrom(data: ClubPageData): ClubBannerState {
  return {
    caption: data.club?.caption ?? "",
    hasCover: data.club?.hasCover ?? false,
    coverUpdatedAt: data.club?.coverUpdatedAt ?? null,
  };
}

function timelineStamp(data: ClubPageData) {
  return [
    data.club?.name ?? "",
    data.club?.caption ?? "",
    data.club?.hasCover ? "1" : "0",
    data.club?.coverUpdatedAt ?? "",
    data.following ? "1" : "0",
    String(data.followerCount),
    ...data.posts.map(
      (post) =>
        `${post.id}:${post.updatedAt}:${post.likeCount}:${post.shareCount}:${post.likedByViewer}:${post.comments
          .map(
            (comment) =>
              `${comment.id}:${comment.updatedAt}:${comment.likedByAuthor}:${comment.replies
                .map((reply) => `${reply.id}:${reply.updatedAt}`)
                .join(",")}`,
          )
          .join(";")}`,
    ),
  ].join("|");
}
