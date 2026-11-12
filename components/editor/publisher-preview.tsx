"use client";

import { useEffect } from "react";
import { WordDesk, WordPageFloats, useWordPageCount } from "@/components/editor/word-desk";
import type { PageSetup } from "@/lib/editor/page-setup";
import { publisherSheet } from "@/lib/editor/publisher-export";
import type { ZoomValue } from "@/lib/editor/zoom";

type PublisherPreviewProps = {
  html: string;
  text: string;
  pageSetup: PageSetup;
  zoom?: ZoomValue;
  onPageCount?: (pageCount: number) => void;
};

export function PublisherPreview({
  html,
  text,
  pageSetup,
  zoom = "fit",
  onPageCount,
}: PublisherPreviewProps) {
  const content = html.trim() && html !== "<p></p>" ? html : null;
  const paragraphs = text
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
  const syncKey = `${content ?? paragraphs.join("\n\n")}:${pageSetup.header}:${pageSetup.footerMode}`;
  const { rootRef, pageCount } = useWordPageCount(true, syncKey);
  const page = publisherSheet();

  useEffect(() => {
    onPageCount?.(pageCount);
  }, [onPageCount, pageCount]);

  return (
    <WordDesk pageColor="#ffffff" pageWidth={page.width} zoom={zoom}>
      <div
        ref={rootRef}
        data-publisher-preview=""
        lang="pt-BR"
        className="publisher-preview word-with-pages hyphenate text-justify text-black"
        style={
          {
            "--word-page-width": page.width,
            "--word-page-height": page.height,
            "--word-page-margin": page.margin,
          } as React.CSSProperties
        }
      >
        <div className="word-first-page-header">{pageSetup.header}</div>
        <WordPageFloats
          pageCount={pageCount}
          header={pageSetup.header}
          footerMode={pageSetup.footerMode}
        />
        {content ? (
          <div
            className="word-page-contents"
            dangerouslySetInnerHTML={{ __html: content }}
          />
        ) : paragraphs.length > 0 ? (
          paragraphs.map((paragraph, index) => (
            <p key={`${index}-${paragraph.slice(0, 16)}`}>{paragraph}</p>
          ))
        ) : (
          <p>Ainda não há texto neste documento.</p>
        )}
      </div>
    </WordDesk>
  );
}
