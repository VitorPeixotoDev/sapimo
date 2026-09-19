"use client";

import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { resolveAuthorSiteInk } from "@/lib/author-site/contrast";
import {
  AUTHOR_SITE_TEXT_COLORS,
  type AuthorPageData,
} from "@/lib/author-site/page-data";

export function AuthorSiteInkScope({
  data,
  children,
}: {
  data: AuthorPageData;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inkHex =
    AUTHOR_SITE_TEXT_COLORS[data.textColorId]?.hex ??
    AUTHOR_SITE_TEXT_COLORS.tinta.hex;
  const ink = resolveAuthorSiteInk(data.theme, inkHex);

  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    node.style.setProperty("--as-page-fg", ink.pageFg);
    node.style.setProperty("--as-on-dark", ink.onDark);
    node.style.setProperty("--as-on-hero", ink.onHero);
    node.style.setProperty("--as-accent", ink.accent);
    node.style.setProperty("color", ink.pageFg);
  }, [ink.accent, ink.onDark, ink.onHero, ink.pageFg]);

  return (
    <div
      ref={ref}
      data-author-site=""
      data-text-color={data.textColorId}
      style={
        {
          color: ink.pageFg,
          "--as-page-fg": ink.pageFg,
          "--as-on-dark": ink.onDark,
          "--as-on-hero": ink.onHero,
          "--as-accent": ink.accent,
        } as CSSProperties
      }
    >
      {children}
    </div>
  );
}
