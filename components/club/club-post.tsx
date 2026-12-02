"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Heart,
  ImagePlus,
  Loader2,
  MessageCircle,
  Pencil,
  Share,
  Trash2,
  X,
} from "lucide-react";
import { compressSiteImage } from "@/lib/author-site/compress-site-image";
import { CLUB_POST_MAX } from "@/lib/club/limits";
import { AuthorMark, ProfileLink } from "@/components/dashboard/profile-link";
import { clubAuthorHref, clubCoverSrc } from "@/lib/club/paths";
import { shareUrl } from "@/lib/site";
import { formatClubTime } from "@/lib/club/text";
import type { ClubCommentView, ClubPostView, ClubReplyView } from "@/lib/club/types";
import {
  commentOnClubPost,
  editClubComment,
  editClubPost,
  followAuthorClub,
  likeClubComment,
  likeClubPost,
  removeClubComment,
  removeClubPost,
  shareClubPost,
} from "@/src/actions/club";
import { cn } from "@/lib/utils";

export function ClubPost({
  post,
  authorId,
  authorName,
  authorImage,
  authorHint,
  profileHref,
  profileBackHref,
  onProfileNavigate,
  onFollowingChange,
  viewerId,
  isOwner,
  following,
  onChange,
  onDelete,
  onOpenCover,
}: {
  post: ClubPostView;
  authorId: string;
  authorName: string;
  authorImage: string | null;
  authorHint?: string;
  profileHref?: string;
  profileBackHref?: string;
  onProfileNavigate?: () => void;
  onFollowingChange?: (authorId: string, following: boolean) => void;
  viewerId: string;
  isOwner: boolean;
  following: boolean;
  onChange: (post: ClubPostView) => void;
  onDelete: (postId: string) => void;
  onOpenCover?: (postId: string) => void;
}) {
  const shared = {
    post,
    authorId,
    authorName,
    authorImage,
    authorHint,
    profileHref,
    profileBackHref,
    onProfileNavigate,
    onFollowingChange,
    viewerId,
    isOwner,
    following,
    onChange,
    onDelete,
    onOpenCover,
  };
  return (
    <article id={`post-${post.id}`} className="scroll-mt-24">
      <div className="md:hidden">
        <FeedPost {...shared} />
      </div>
      <div className="hidden md:block">
        <BlogPost {...shared} />
      </div>
    </article>
  );
}

function PostCover({
  src,
  authorName,
  className,
  onOpen,
}: {
  src: string;
  authorName: string;
  className: string;
  onOpen?: () => void;
}) {
  if (!onOpen) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt="" className={className} />
    );
  }
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Ver a imagem da postagem de ${authorName} por inteiro`}
      className="block w-full cursor-zoom-in"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" className={className} />
    </button>
  );
}

function BlogPost(props: Omit<PostProps, "layout">) {
  const { post, authorName, authorImage, authorHint, profileHref, onOpenCover } = props;
  return (
    <div className="overflow-hidden rounded-[28px] border border-white/60 bg-white/75 shadow-sm shadow-black/5">
      {profileHref ? (
        <div className="flex items-center gap-3 px-7 pt-6 sm:px-8">
          <AuthorIdentity
            href={profileHref}
            authorId={props.authorId}
            name={authorName}
            image={authorImage}
            hint={authorHint}
            onNavigate={props.onProfileNavigate}
          />
          <ClubTime iso={post.createdAt} />
        </div>
      ) : null}
      {post.hasCover ? (
        <PostCover
          src={clubCoverSrc(post.id, post.updatedAt)}
          authorName={authorName}
          className={cn("aspect-[2/1] w-full object-cover", profileHref && "mt-4")}
          onOpen={onOpenCover ? () => onOpenCover(post.id) : undefined}
        />
      ) : null}
      <div className="px-7 py-6 sm:px-8">
        <PostBody {...props} layout="blog" />
      </div>
    </div>
  );
}

function FeedPost(props: Omit<PostProps, "layout">) {
  const { authorName, authorImage, profileHref } = props;
  const avatar = <Avatar name={authorName} image={authorImage} />;
  return (
    <div className="flex gap-3 border-b border-ink/10 px-4 py-4">
      {profileHref ? (
        <Link
          href={profileHref}
          aria-label={`Perfil de ${authorName}, autor`}
          onClick={props.onProfileNavigate}
          className="shrink-0"
        >
          {avatar}
        </Link>
      ) : (
        avatar
      )}
      <div className="min-w-0 flex-1">
        <PostBody {...props} layout="feed" />
      </div>
    </div>
  );
}

type PostProps = {
  post: ClubPostView;
  authorId: string;
  authorName: string;
  authorImage: string | null;
  authorHint?: string;
  profileHref?: string;
  profileBackHref?: string;
  onProfileNavigate?: () => void;
  onFollowingChange?: (authorId: string, following: boolean) => void;
  viewerId: string;
  isOwner: boolean;
  following: boolean;
  onChange: (post: ClubPostView) => void;
  onDelete: (postId: string) => void;
  onOpenCover?: (postId: string) => void;
  layout: "blog" | "feed";
};

function PostBody({
  post,
  authorId,
  authorName,
  authorImage,
  authorHint,
  profileHref,
  profileBackHref,
  onProfileNavigate,
  onFollowingChange,
  viewerId,
  isOwner,
  following,
  onChange,
  onDelete,
  onOpenCover,
  layout,
}: PostProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(post.body);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [removeCover, setRemoveCover] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const feed = layout === "feed";

  async function saveEdit() {
    setPending("edit");
    setError(null);
    const cover = coverUrl
      ? { type: "replace" as const, dataUrl: coverUrl }
      : removeCover
        ? { type: "remove" as const }
        : { type: "keep" as const };
    const result = await editClubPost(post.id, draft, cover);
    setPending(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onChange({
      ...post,
      body: result.body,
      hasCover: result.hasCover,
      updatedAt: result.updatedAt,
    });
    setEditing(false);
    setCoverUrl(null);
    setRemoveCover(false);
  }

  async function remove() {
    if (!window.confirm("Apagar esta postagem?")) return;
    setPending("delete");
    const result = await removeClubPost(post.id);
    setPending(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onDelete(post.id);
  }

  async function toggleLike() {
    const next = !post.likedByViewer;
    setPending("like");
    const result = await likeClubPost(post.id, next);
    setPending(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onChange({ ...post, likedByViewer: result.liked, likeCount: result.likeCount });
  }

  async function share() {
    const url = shareUrl(`${clubAuthorHref(authorId)}#post-${post.id}`);
    const payload = {
      title: authorName,
      text: post.body.slice(0, 140),
      url,
    };
    setError(null);
    try {
      if (navigator.share) {
        await navigator.share(payload);
      } else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
      }
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === "AbortError") return;
      try {
        await navigator.clipboard.writeText(url);
        setCopied(true);
      } catch {
        setError("Não foi possível compartilhar.");
        return;
      }
    }
    const result = await shareClubPost(post.id);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onChange({ ...post, shareCount: result.shareCount });
  }

  async function pickCover(file: File) {
    setError(null);
    try {
      const next = await compressSiteImage(file, "cover");
      setCoverUrl(next);
      setRemoveCover(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível usar esta imagem.");
    }
  }

  const comments = (
    <CommentList
      post={post}
      viewerId={viewerId}
      isOwner={isOwner}
      following={following}
      pending={pending}
      setPending={setPending}
      setError={setError}
      onChange={onChange}
      layout={layout}
      profileBackHref={profileBackHref}
    />
  );

  return (
    <div>
      {feed ? (
        <div className="flex items-start gap-2">
          {profileHref ? (
            <Link href={profileHref} onClick={onProfileNavigate} className="min-w-0 flex-1">
              <span className="flex min-w-0 items-center gap-1.5">
                <span className="truncate text-sm font-medium text-ink">{authorName}</span>
                <AuthorMark userId={authorId} />
              </span>
              {authorHint ? (
                <span className="mt-0.5 block truncate text-[11px] text-ink/45">{authorHint}</span>
              ) : null}
            </Link>
          ) : (
            <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">{authorName}</span>
          )}
          {profileHref && authorId !== viewerId ? (
            <FollowPostButton
              authorId={authorId}
              authorName={authorName}
              following={following}
              onChange={(next) => onFollowingChange?.(authorId, next)}
              onError={setError}
            />
          ) : null}
          <ClubTime iso={post.createdAt} />
        </div>
      ) : profileHref ? null : (
        <ClubTime iso={post.createdAt} />
      )}

      {editing ? (
        <div className="mt-3">
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            rows={feed ? 4 : 6}
            maxLength={CLUB_POST_MAX}
            className="w-full resize-y rounded-2xl border border-ink/15 bg-white/80 px-3 py-3 text-sm leading-relaxed text-ink outline-none"
          />
          <div className="mt-2 flex justify-end">
            <PostCharacterCount value={draft} />
          </div>
          <CoverField
            preview={coverUrl}
            existing={post.hasCover && !removeCover && !coverUrl ? clubCoverSrc(post.id, post.updatedAt) : null}
            onPick={pickCover}
            onClear={() => {
              setCoverUrl(null);
              setRemoveCover(true);
            }}
          />
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => void saveEdit()}
              disabled={pending !== null || draft.trim().length < 1 || draft.length > CLUB_POST_MAX}
              className="inline-flex h-10 items-center rounded-2xl bg-ink px-4 text-sm font-medium text-paper disabled:opacity-50"
            >
              {pending === "edit" ? <Loader2 className="size-4 animate-spin" /> : "Salvar"}
            </button>
            <button
              type="button"
              onClick={() => {
                setEditing(false);
                setDraft(post.body);
                setCoverUrl(null);
                setRemoveCover(false);
              }}
              className="inline-flex h-10 items-center rounded-2xl px-3 text-sm text-ink/70"
            >
              Cancelar
            </button>
          </div>
        </div>
      ) : (
        <p
          className={cn(
            "whitespace-pre-wrap text-ink",
            feed ? "mt-1 text-[15px] leading-6" : "mt-4 text-[17px] leading-8",
          )}
        >
          {post.body}
        </p>
      )}

      {!editing && feed && post.hasCover ? (
        <PostCover
          src={clubCoverSrc(post.id, post.updatedAt)}
          authorName={authorName}
          className="mt-3 max-h-80 w-full rounded-2xl object-cover"
          onOpen={onOpenCover ? () => onOpenCover(post.id) : undefined}
        />
      ) : null}

      {error ? <p className="mt-3 text-sm text-red-700">{error}</p> : null}

      <div
        className={cn(
          "flex items-center text-ink/55",
          feed ? "mt-3 gap-5" : "mt-6 gap-2 border-t border-ink/10 pt-4",
        )}
      >
        <ActionButton
          label="Comentar"
          count={countComments(post)}
          icon={MessageCircle}
          compact={feed}
          href={`#comentarios-${layout}-${post.id}`}
        />
        <ActionButton
          label={post.likedByViewer ? "Descurtir" : "Curtir"}
          count={post.likeCount}
          icon={Heart}
          compact={feed}
          pressed={post.likedByViewer}
          pending={pending === "like"}
          onClick={() => void toggleLike()}
        />
        <ActionButton
          label={copied ? "Link copiado" : "Compartilhar"}
          count={post.shareCount}
          icon={Share}
          compact={feed}
          onClick={() => void share()}
        />
        {isOwner && !editing ? (
          <>
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="inline-flex items-center gap-1 text-xs text-ink/45 hover:text-ink"
            >
              <Pencil className="size-3.5" />
              {feed ? null : "Editar"}
            </button>
            <button
              type="button"
              onClick={() => void remove()}
              disabled={pending !== null}
              className="inline-flex items-center gap-1 text-xs text-ink/45 hover:text-ink"
            >
              {pending === "delete" ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Trash2 className="size-3.5" />
              )}
              {feed ? null : "Apagar"}
            </button>
          </>
        ) : null}
      </div>
      {comments}
    </div>
  );
}

function CommentList({
  post,
  viewerId,
  isOwner,
  following,
  pending,
  setPending,
  setError,
  onChange,
  layout,
  profileBackHref,
}: {
  post: ClubPostView;
  viewerId: string;
  isOwner: boolean;
  following: boolean;
  pending: string | null;
  setPending: (value: string | null) => void;
  setError: (value: string | null) => void;
  onChange: (post: ClubPostView) => void;
  layout: "blog" | "feed";
  profileBackHref?: string;
}) {
  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState("");
  const feed = layout === "feed";

  async function publishComment() {
    setPending("comment");
    setError(null);
    const result = await commentOnClubPost(post.id, draft, null);
    setPending(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onChange({ ...post, comments: [...post.comments, result.comment] });
    setDraft("");
  }

  async function publishReply(parentId: string) {
    setPending(`reply:${parentId}`);
    setError(null);
    const result = await commentOnClubPost(post.id, replyDraft, parentId);
    setPending(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onChange({
      ...post,
      comments: post.comments.map((comment) =>
        comment.id === parentId
          ? { ...comment, replies: [...comment.replies, result.comment] }
          : comment,
      ),
    });
    setReplyDraft("");
    setReplyTo(null);
  }

  return (
    <div
      id={`comentarios-${layout}-${post.id}`}
      className={cn(feed ? "mt-3 scroll-mt-28" : "mt-6")}
    >
      {feed && profileBackHref ? (
        <Link
          href={profileBackHref}
          className="mb-3 inline-flex w-fit items-center gap-1.5 text-xs text-ink/40 transition hover:text-ink/70"
        >
          <ArrowLeft className="size-3.5" strokeWidth={1.5} />
          Voltar ao perfil
        </Link>
      ) : null}
      {post.comments.length > 0 ? (
        <ul className={cn("flex flex-col", feed ? "gap-3" : "gap-4")}>
          {post.comments.map((comment) => (
            <li key={comment.id}>
              <CommentItem
                comment={comment}
                post={post}
                viewerId={viewerId}
                isOwner={isOwner}
                pending={pending}
                setPending={setPending}
                setError={setError}
                onChange={onChange}
                layout={layout}
                replying={replyTo === comment.id}
                replyDraft={replyDraft}
                onReplyDraft={setReplyDraft}
                onStartReply={() => {
                  setReplyTo(comment.id);
                  setReplyDraft("");
                }}
                onCancelReply={() => setReplyTo(null)}
                onPublishReply={() => void publishReply(comment.id)}
              />
            </li>
          ))}
        </ul>
      ) : null}

      {isOwner ? null : following ? (
        <CommentComposer
          value={draft}
          placeholder="Comente esta postagem"
          pending={pending === "comment"}
          onChange={setDraft}
          onSubmit={() => void publishComment()}
        />
      ) : (
        <p className={cn("text-sm text-ink/55", post.comments.length > 0 && "mt-4")}>
          Siga o clube para comentar.
        </p>
      )}
    </div>
  );
}

function CommentItem({
  comment,
  post,
  viewerId,
  isOwner,
  pending,
  setPending,
  setError,
  onChange,
  layout,
  replying,
  replyDraft,
  onReplyDraft,
  onStartReply,
  onCancelReply,
  onPublishReply,
}: {
  comment: ClubCommentView;
  post: ClubPostView;
  viewerId: string;
  isOwner: boolean;
  pending: string | null;
  setPending: (value: string | null) => void;
  setError: (value: string | null) => void;
  onChange: (post: ClubPostView) => void;
  layout: "blog" | "feed";
  replying: boolean;
  replyDraft: string;
  onReplyDraft: (value: string) => void;
  onStartReply: () => void;
  onCancelReply: () => void;
  onPublishReply: () => void;
}) {
  return (
    <div>
      <CommentCard
        item={comment}
        mine={comment.userId === viewerId}
        canLike={isOwner && comment.userId !== viewerId}
        pending={pending}
        setPending={setPending}
        setError={setError}
        layout={layout}
        onSave={async (body) => {
          const result = await editClubComment(comment.id, body);
          if (!result.ok) return result;
          onChange({
            ...post,
            comments: post.comments.map((entry) =>
              entry.id === comment.id
                ? { ...entry, body: result.body, updatedAt: result.updatedAt }
                : entry,
            ),
          });
          return result;
        }}
        onDelete={async () => {
          const result = await removeClubComment(comment.id);
          if (!result.ok) return result;
          onChange({
            ...post,
            comments: post.comments.filter((entry) => entry.id !== comment.id),
          });
          return result;
        }}
        onLike={async (liked) => {
          const result = await likeClubComment(comment.id, liked);
          if (!result.ok) return result;
          onChange({
            ...post,
            comments: post.comments.map((entry) =>
              entry.id === comment.id ? { ...entry, likedByAuthor: result.liked } : entry,
            ),
          });
          return result;
        }}
      />
      {comment.replies.length > 0 ? (
        <ul className="mt-2 ml-8 flex flex-col gap-2 border-l border-ink/10 pl-3">
          {comment.replies.map((reply) => (
            <li key={reply.id}>
              <CommentCard
                item={reply}
                mine={reply.userId === viewerId}
                canLike={false}
                pending={pending}
                setPending={setPending}
                setError={setError}
                layout={layout}
                onSave={async (body) => {
                  const result = await editClubComment(reply.id, body);
                  if (!result.ok) return result;
                  onChange({
                    ...post,
                    comments: post.comments.map((entry) =>
                      entry.id === comment.id
                        ? {
                            ...entry,
                            replies: entry.replies.map((item) =>
                              item.id === reply.id
                                ? { ...item, body: result.body, updatedAt: result.updatedAt }
                                : item,
                            ),
                          }
                        : entry,
                    ),
                  });
                  return result;
                }}
                onDelete={async () => {
                  const result = await removeClubComment(reply.id);
                  if (!result.ok) return result;
                  onChange({
                    ...post,
                    comments: post.comments.map((entry) =>
                      entry.id === comment.id
                        ? {
                            ...entry,
                            replies: entry.replies.filter((item) => item.id !== reply.id),
                          }
                        : entry,
                    ),
                  });
                  return result;
                }}
              />
            </li>
          ))}
        </ul>
      ) : null}
      {isOwner ? (
        replying ? (
          <div className="mt-2 ml-8">
            <CommentComposer
              value={replyDraft}
              placeholder="Responder"
              pending={pending === `reply:${comment.id}`}
              onChange={onReplyDraft}
              onSubmit={onPublishReply}
              onCancel={onCancelReply}
            />
          </div>
        ) : (
          <button
            type="button"
            onClick={onStartReply}
            className="mt-1 ml-11 text-xs font-medium text-ink/50 hover:text-ink"
          >
            Responder
          </button>
        )
      ) : null}
    </div>
  );
}

function CommentCard({
  item,
  mine,
  canLike,
  pending,
  setPending,
  setError,
  onSave,
  onDelete,
  onLike,
  layout,
}: {
  item: ClubReplyView & { likedByAuthor?: boolean };
  mine: boolean;
  canLike: boolean;
  pending: string | null;
  setPending: (value: string | null) => void;
  setError: (value: string | null) => void;
  onSave: (body: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  onDelete: () => Promise<{ ok: true } | { ok: false; error: string }>;
  onLike?: (liked: boolean) => Promise<{ ok: true } | { ok: false; error: string }>;
  layout: "blog" | "feed";
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(item.body);
  const edited =
    new Date(item.updatedAt).getTime() - new Date(item.createdAt).getTime() > 2000;
  const feed = layout === "feed";

  async function save() {
    setPending(`comment:${item.id}`);
    setError(null);
    const result = await onSave(draft);
    setPending(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setEditing(false);
  }

  async function remove() {
    if (!window.confirm("Apagar este comentário?")) return;
    setPending(`comment:${item.id}`);
    setError(null);
    const result = await onDelete();
    setPending(null);
    if (!result.ok) setError(result.error);
  }

  async function like() {
    if (!onLike) return;
    setPending(`like-comment:${item.id}`);
    setError(null);
    const result = await onLike(!item.likedByAuthor);
    setPending(null);
    if (!result.ok) setError(result.error);
  }

  return (
    <div className="min-w-0 flex-1">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <ProfileLink
          userId={item.userId}
          name={item.authorName}
          image={item.authorImage}
          author={item.isAuthor}
        />
          <ClubTime iso={item.createdAt} />
          {edited ? <span className="text-[11px] text-ink/40">editado</span> : null}
          {item.likedByAuthor ? <AuthorLikeBadge /> : null}
        </div>
        {editing ? (
          <CommentComposer
            value={draft}
            placeholder="Editar comentário"
            pending={pending === `comment:${item.id}`}
            onChange={setDraft}
            onSubmit={() => void save()}
            onCancel={() => {
              setDraft(item.body);
              setEditing(false);
            }}
          />
        ) : (
          <p className={cn("whitespace-pre-wrap text-ink", feed ? "text-sm leading-5" : "text-sm leading-6")}>
            {item.body}
          </p>
        )}
        {!editing ? (
          <div className="mt-1 flex items-center gap-3 text-[11px] text-ink/50">
            {mine ? (
              <>
                <button type="button" onClick={() => setEditing(true)} className="hover:text-ink">
                  Editar
                </button>
                <button type="button" onClick={() => void remove()} className="hover:text-ink">
                  Apagar
                </button>
              </>
            ) : null}
            {canLike ? (
              <button
                type="button"
                aria-pressed={Boolean(item.likedByAuthor)}
                onClick={() => void like()}
                disabled={pending === `like-comment:${item.id}`}
                className="inline-flex items-center gap-1 hover:text-ink"
              >
                <Heart className={cn("size-3", item.likedByAuthor && "fill-current text-ink")} />
                {item.likedByAuthor ? "Curtido" : "Curtir"}
              </button>
            ) : null}
          </div>
        ) : null}
    </div>
  );
}

function CommentComposer({
  value,
  placeholder,
  pending,
  onChange,
  onSubmit,
  onCancel,
}: {
  value: string;
  placeholder: string;
  pending: boolean;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onCancel?: () => void;
}) {
  return (
    <form
      className="mt-2 flex items-end gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        rows={2}
        className="min-w-0 flex-1 resize-y rounded-2xl border border-ink/10 bg-white/70 px-3 py-2 text-sm text-ink outline-none placeholder:text-ink/35"
      />
      <button
        type="submit"
        disabled={pending || value.trim().length < 1}
        aria-label="Publicar comentário"
        className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-ink text-paper disabled:opacity-40"
      >
        {pending ? <Loader2 className="size-4 animate-spin" /> : <MessageCircle className="size-4" />}
      </button>
      {onCancel ? (
        <button type="button" onClick={onCancel} aria-label="Cancelar" className="text-ink/50">
          <X className="size-4" />
        </button>
      ) : null}
    </form>
  );
}

function CoverField({
  preview,
  existing,
  onPick,
  onClear,
}: {
  preview: string | null;
  existing: string | null;
  onPick: (file: File) => void;
  onClear: () => void;
}) {
  const src = preview || existing;
  return (
    <div className="mt-3">
      {src ? (
        <div className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="" className="max-h-48 w-full rounded-2xl object-cover" />
          <button
            type="button"
            onClick={onClear}
            aria-label="Remover capa"
            className="absolute top-2 right-2 inline-flex size-8 items-center justify-center rounded-full bg-white/90 text-ink"
          >
            <X className="size-4" />
          </button>
        </div>
      ) : null}
      <label className="mt-2 inline-flex cursor-pointer items-center gap-2 text-sm text-ink/60">
        <ImagePlus className="size-4" />
        Capa
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) onPick(file);
          }}
        />
      </label>
    </div>
  );
}

function ActionButton({
  label,
  count,
  icon: Icon,
  compact,
  pressed,
  pending,
  onClick,
  href,
}: {
  label: string;
  count: number;
  icon: typeof Heart;
  compact: boolean;
  pressed?: boolean;
  pending?: boolean;
  onClick?: () => void;
  href?: string;
}) {
  const className = cn(
    "inline-flex items-center gap-1.5 rounded-full transition hover:text-ink",
    compact ? "py-1 text-[13px]" : "h-9 px-3 text-sm",
    pressed && "text-ink",
  );
  const content = (
    <>
      {pending ? (
        <Loader2 className="size-4 animate-spin" />
      ) : (
        <Icon className={cn("size-4", pressed && "fill-current")} strokeWidth={1.7} />
      )}
      <span className={compact ? "sr-only" : undefined}>{label}</span>
      <span className="tabular-nums">{count}</span>
    </>
  );
  if (href) {
    return (
      <a href={href} className={className}>
        {content}
      </a>
    );
  }
  return (
    <button type="button" aria-pressed={pressed} onClick={onClick} className={className}>
      {content}
    </button>
  );
}

function AuthorLikeBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-ink px-2 py-0.5 text-[10px] font-medium text-paper">
      <Heart className="size-2.5 fill-current" />
      Curtido pelo autor
    </span>
  );
}

function AuthorIdentity({
  href,
  authorId,
  name,
  image,
  hint,
  onNavigate,
}: {
  href: string;
  authorId: string;
  name: string;
  image: string | null;
  hint?: string;
  onNavigate?: () => void;
}) {
  return (
    <Link
      href={href}
      aria-label={`Perfil de ${name}, autor`}
      onClick={onNavigate}
      className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl py-1 pr-2 transition hover:bg-white/70"
    >
      <Avatar name={name} image={image} />
      <span className="min-w-0">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="truncate text-sm font-medium text-ink">{name}</span>
          <AuthorMark userId={authorId} />
        </span>
        {hint ? (
          <span className="mt-0.5 block truncate text-[11px] text-ink/45">{hint}</span>
        ) : null}
      </span>
    </Link>
  );
}

function Avatar({
  name,
  image,
  size = "md",
}: {
  name: string;
  image: string | null;
  size?: "sm" | "md";
}) {
  const dimension = size === "sm" ? "size-7" : "size-10";
  if (image) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={image}
        alt=""
        referrerPolicy="no-referrer"
        className={cn(dimension, "shrink-0 rounded-full object-cover")}
      />
    );
  }
  return (
    <span
      className={cn(
        dimension,
        "inline-flex shrink-0 items-center justify-center rounded-full bg-ink/10 text-xs font-medium text-ink",
      )}
    >
      {name.slice(0, 1).toUpperCase() || "A"}
    </span>
  );
}

function ClubTime({ iso }: { iso: string }) {
  return (
    <time dateTime={iso} suppressHydrationWarning className="shrink-0 text-[11px] text-ink/40">
      {formatClubTime(iso)}
    </time>
  );
}

function FollowPostButton({
  authorId,
  authorName,
  following,
  onChange,
  onError,
}: {
  authorId: string;
  authorName: string;
  following: boolean;
  onChange: (following: boolean) => void;
  onError: (message: string) => void;
}) {
  const [pending, setPending] = useState(false);
  const [current, setCurrent] = useState(following);

  useEffect(() => {
    setCurrent(following);
  }, [following]);

  async function toggle() {
    if (pending) return;
    const next = !current;
    setCurrent(next);
    onChange(next);
    setPending(true);
    const result = await followAuthorClub(authorId, next);
    setPending(false);
    if (!result.ok) {
      setCurrent(!next);
      onChange(!next);
      onError(result.error);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void toggle()}
      disabled={pending}
      aria-pressed={current}
      aria-label={current ? `Deixar de seguir ${authorName}` : `Seguir ${authorName}`}
      className={cn(
        "shrink-0 rounded-full px-3 py-1 text-xs font-semibold disabled:opacity-50",
        current ? "border border-ink/15 text-ink/60" : "bg-ink text-paper",
      )}
    >
      {current ? "Seguindo" : "Seguir"}
    </button>
  );
}

export function PostCharacterCount({ value }: { value: string }) {
  const over = value.length > CLUB_POST_MAX;
  return (
    <span className={cn("text-xs tabular-nums", over ? "text-red-700" : "text-ink/40")}>
      {value.length}/{CLUB_POST_MAX}
    </span>
  );
}

function countComments(post: ClubPostView) {
  return post.comments.reduce((sum, comment) => sum + 1 + comment.replies.length, 0);
}
