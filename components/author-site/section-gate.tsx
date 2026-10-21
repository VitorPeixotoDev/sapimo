"use client";

import type { ReactNode } from "react";
import {
  isAuthorSectionEnabled,
  type AuthorPageData,
  type AuthorSiteSectionId,
} from "@/lib/author-site/page-data";

export function SectionGate({
  section,
  label,
  data,
  isEditing,
  onChange,
  children,
}: {
  section: AuthorSiteSectionId;
  label: string;
  data: AuthorPageData;
  isEditing: boolean;
  onChange: (patch: (current: AuthorPageData) => AuthorPageData) => void;
  children: ReactNode;
}) {
  const enabled = isAuthorSectionEnabled(data.sections, section);

  function setEnabled(next: boolean) {
    onChange((current) => ({
      ...current,
      sections: { ...current.sections, [section]: next },
    }));
  }

  if (!enabled && !isEditing) return null;

  if (!enabled) {
    return (
      <div
        id={section}
        className="mx-auto my-6 flex max-w-3xl scroll-mt-24 items-center justify-between gap-3 rounded-2xl border border-dashed border-neutral-400/80 bg-white/90 px-4 py-3 text-sm text-neutral-800 shadow-sm"
      >
        <span>{label} não aparece no site publicado</span>
        <button
          type="button"
          onClick={() => setEnabled(true)}
          className="shrink-0 rounded-full bg-neutral-900 px-3 py-1.5 text-[11px] font-medium tracking-[0.14em] text-white uppercase"
        >
          Exibir
        </button>
      </div>
    );
  }

  return (
    <>
      {isEditing ? (
        <div className="mx-auto flex max-w-5xl justify-end px-4 pt-4">
          <button
            type="button"
            onClick={() => setEnabled(false)}
            className="rounded-full border border-neutral-300 bg-white/95 px-3 py-1 text-[10px] font-medium tracking-[0.16em] text-neutral-700 uppercase shadow-sm"
          >
            Omitir {label}
          </button>
        </div>
      ) : null}
      {children}
    </>
  );
}
