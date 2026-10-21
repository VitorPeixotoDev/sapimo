import type { ReactNode } from "react";
import type { AuthorSiteLinkKind } from "@/lib/author-site/site-links";

export function ContactMark({
  kind,
  className = "size-[1.15em]",
}: {
  kind: AuthorSiteLinkKind;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {markPath(kind)}
    </svg>
  );
}

function markPath(kind: AuthorSiteLinkKind): ReactNode {
  switch (kind) {
    case "instagram":
      return (
        <>
          <rect x="4" y="4" width="16" height="16" rx="4" />
          <circle cx="12" cy="12" r="3.5" />
          <circle cx="17.2" cy="6.8" r="0.8" fill="currentColor" stroke="none" />
        </>
      );
    case "facebook":
      return <path d="M14 8h2V5h-2a3 3 0 0 0-3 3v2H9v3h2v6h3v-6h2.2l.8-3H14V8.5c0-.3.2-.5.5-.5H16" />;
    case "x":
      return <path d="M5 5l14 14M19 5L5 19" />;
    case "youtube":
      return (
        <>
          <rect x="3" y="6.5" width="18" height="11" rx="3" />
          <path d="M11 10.5v4l4-2z" fill="currentColor" stroke="none" />
        </>
      );
    case "tiktok":
      return <path d="M9 18a3 3 0 1 1-2-2.83V6h6a4 4 0 0 0 4 4" />;
    case "linkedin":
      return (
        <>
          <rect x="4" y="4" width="16" height="16" rx="2" />
          <path d="M8 11v5M8 8h.01M12 16v-3.2a2 2 0 0 1 4 0V16" />
        </>
      );
    case "threads":
      return <path d="M9 8a5 5 0 0 1 7.2 1.2A4.5 4.5 0 0 1 12 17.5 4.5 4.5 0 0 1 7.5 13c0-1.2.4-2.2 1.2-3" />;
    case "whatsapp":
      return (
        <>
          <path d="M6 18.5l1.1-3A7 7 0 1 1 9.2 17.4L6 18.5z" />
          <path d="M9.2 10.2c.2 1.6 1.8 3 3.4 3.3" />
        </>
      );
    case "telegram":
      return <path d="M5 12.2L19 6l-4.2 13.2-3.2-4.4L5 12.2zm6.6 4.6l1.2-3.2" />;
    case "email":
      return (
        <>
          <rect x="3.5" y="6" width="17" height="12" rx="2" />
          <path d="M4 7l8 6 8-6" />
        </>
      );
    case "phone":
      return (
        <path d="M8 4.5h2.2l1.2 3-1.6 1a11 11 0 0 0 5.5 5.5l1-1.6 3 1.2V16a2 2 0 0 1-2.2 2A13.5 13.5 0 0 1 6 6.7 2 2 0 0 1 8 4.5z" />
      );
    case "spotify":
      return (
        <>
          <circle cx="12" cy="12" r="8" />
          <path d="M8 10.2c2.4-1 5.2-.8 7.6.4M8.4 13c1.9-.7 4.2-.6 6.2.3M8.8 15.6c1.4-.4 3-.3 4.4.2" />
        </>
      );
    case "goodreads":
      return (
        <>
          <path d="M6 5.5h8.5A3.5 3.5 0 0 1 18 9v0a3.5 3.5 0 0 1-3.5 3.5H6z" />
          <path d="M6 4.5v15" />
        </>
      );
    case "skoob":
      return (
        <>
          <path d="M6 5.5h9.5A2.5 2.5 0 0 1 18 8v10.5H8.5A2.5 2.5 0 0 0 6 21" />
          <path d="M6 5.5V21" />
          <path d="M10 9.5h5M10 12.5h5" />
        </>
      );
    case "substack":
      return (
        <>
          <path d="M4 7h16" />
          <path d="M4 12h16" />
          <path d="M4 17h10" />
        </>
      );
    case "amazon":
      return <path d="M6 15.5c3 2 9 2 12-1M7 8h10M8 12h8" />;
    case "linktree":
      return (
        <>
          <path d="M12 21V11" />
          <path d="M12 15c-3.2 0-5-1.6-5-3.6 2.2.1 3.8 1.2 5 3.2 1.2-2 2.8-3.1 5-3.2 0 2-1.8 3.6-5 3.6z" />
          <path d="M12 11c-2.2-1.2-3.2-3-2.6-5.2 2 .4 3.2 2 2.6 5.2z" />
        </>
      );
    case "website":
      return (
        <>
          <circle cx="12" cy="12" r="8" />
          <path d="M4 12h16M12 4c2.2 2.4 3.2 5 3.2 8s-1 5.6-3.2 8c-2.2-2.4-3.2-5-3.2-8s1-5.6 3.2-8z" />
        </>
      );
    default:
      return (
        <>
          <path d="M10 13a5 5 0 0 0 7.1.1l1.4-1.4a5 5 0 0 0-7.1-7.1L10.2 5.8" />
          <path d="M14 11a5 5 0 0 0-7.1-.1L5.5 12.3a5 5 0 0 0 7.1 7.1l1.2-1.2" />
        </>
      );
  }
}
