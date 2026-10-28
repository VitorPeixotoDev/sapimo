import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export function CommunityBackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="inline-flex w-fit items-center gap-2 rounded-2xl border border-white/50 bg-white/50 px-3 py-2 text-sm text-ink shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white/80"
    >
      <ArrowLeft className="size-4" strokeWidth={1.6} />
      {label}
    </Link>
  );
}
