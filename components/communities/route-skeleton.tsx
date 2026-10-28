"use client";

import { usePathname } from "next/navigation";

type CommunitySkeletonVariant = "explore" | "community" | "topic" | "form" | "manage" | "profile";

export function CommunityRouteSkeleton() {
  const pathname = usePathname();
  const variant = skeletonVariant(pathname);

  return (
    <div
      aria-busy
      aria-label="Carregando"
      className="flex h-dvh w-full overflow-hidden bg-paper md:flex-row"
    >
      <aside className="hidden w-72 shrink-0 flex-col gap-3 border-r border-white/40 p-6 md:flex">
        <Pulse className="h-16 w-full rounded-3xl" />
        <Pulse className="h-16 w-full rounded-2xl" />
        <Pulse className="h-16 w-full rounded-2xl" />
        <Pulse className="h-16 w-full rounded-2xl" />
      </aside>
      <div className="min-w-0 flex-1 overflow-hidden p-4 md:p-8">
        {variant === "explore" ? <ExploreSkeleton /> : null}
        {variant === "community" ? <CommunitySkeleton /> : null}
        {variant === "topic" ? <TopicSkeleton /> : null}
        {variant === "form" ? <FormSkeleton /> : null}
        {variant === "manage" ? <ManageSkeleton /> : null}
        {variant === "profile" ? <ProfileSkeleton /> : null}
      </div>
    </div>
  );
}

function skeletonVariant(pathname: string): CommunitySkeletonVariant {
  if (pathname === "/dashboard/comunidade") return "manage";
  if (pathname.startsWith("/dashboard/comunidade/")) return "profile";
  if (pathname.includes("/topico/")) return "topic";
  if (
    pathname.endsWith("/novo") ||
    pathname.endsWith("/nova") ||
    pathname.endsWith("/editar")
  ) {
    return "form";
  }
  if (/^\/dashboard\/comunidades\/[^/]+/.test(pathname)) return "community";
  return "explore";
}

function ExploreSkeleton() {
  return (
    <div className="mx-auto w-full max-w-4xl">
      <Pulse className="h-3 w-16 rounded-md" />
      <Pulse className="mt-3 h-8 w-48 rounded-xl" />
      <Pulse className="mt-3 h-4 w-72 max-w-full rounded-lg" />
      <Pulse className="mt-6 h-12 w-full rounded-2xl" />
      <div className="mt-4 flex gap-2">
        <Pulse className="h-9 w-20 rounded-full" />
        <Pulse className="h-9 w-24 rounded-full" />
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
      </div>
    </div>
  );
}

function CommunitySkeleton() {
  return (
    <div className="mx-auto w-full max-w-4xl">
      <Pulse className="h-52 w-full rounded-[28px]" />
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <div>
          <div className="flex items-center justify-between">
            <Pulse className="h-6 w-24 rounded-lg" />
            <Pulse className="h-11 w-32 rounded-2xl" />
          </div>
          <div className="mt-4 overflow-hidden rounded-[28px] border border-white/60">
            <RowSkeleton />
            <RowSkeleton />
            <RowSkeleton />
            <RowSkeleton />
          </div>
        </div>
        <Pulse className="hidden h-72 rounded-[28px] lg:block" />
      </div>
    </div>
  );
}

function TopicSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <Pulse className="h-8 w-40 rounded-lg" />
      <Pulse className="h-36 w-full rounded-[28px]" />
      <Pulse className="h-28 w-full rounded-[28px]" />
      <Pulse className="h-28 w-full rounded-[28px]" />
      <Pulse className="ml-8 h-24 w-[calc(100%-2rem)] rounded-[28px]" />
    </div>
  );
}

function FormSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      <Pulse className="h-8 w-36 rounded-lg" />
      <Pulse className="h-3 w-20 rounded-md" />
      <Pulse className="h-8 w-48 rounded-xl" />
      <Pulse className="mt-2 h-12 w-full rounded-2xl" />
      <Pulse className="h-28 w-full rounded-2xl" />
      <Pulse className="h-12 w-36 rounded-2xl" />
    </div>
  );
}

function ManageSkeleton() {
  return (
    <div className="mx-auto w-full max-w-4xl">
      <Pulse className="h-3 w-20 rounded-md" />
      <Pulse className="mt-3 h-8 w-56 rounded-xl" />
      <Pulse className="mt-3 h-4 w-80 max-w-full rounded-lg" />
      <div className="mt-6 flex flex-col gap-4">
        <Pulse className="h-36 w-full rounded-[28px]" />
        <Pulse className="h-36 w-full rounded-[28px]" />
      </div>
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      <Pulse className="h-8 w-28 rounded-lg" />
      <Pulse className="h-40 w-full rounded-[28px]" />
      <Pulse className="h-24 w-full rounded-[28px]" />
    </div>
  );
}

function CardSkeleton() {
  return (
    <div className="overflow-hidden rounded-[28px] border border-white/60">
      <Pulse className="h-28 w-full rounded-none" />
      <div className="p-4">
        <Pulse className="h-5 w-2/3 rounded-md" />
        <Pulse className="mt-3 h-4 w-full rounded-md" />
        <Pulse className="mt-2 h-4 w-4/5 rounded-md" />
      </div>
    </div>
  );
}

function RowSkeleton() {
  return (
    <div className="flex gap-3 border-t border-ink/10 px-4 py-4 first:border-t-0">
      <Pulse className="size-4 shrink-0 rounded-md" />
      <div className="min-w-0 flex-1">
        <Pulse className="h-4 w-3/4 rounded-md" />
        <Pulse className="mt-2 h-3 w-1/2 rounded-md" />
      </div>
    </div>
  );
}

function Pulse({ className }: { className: string }) {
  return <div className={`animate-pulse bg-ink/10 ${className}`} />;
}
