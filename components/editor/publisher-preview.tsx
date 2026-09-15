"use client";

import { WordDesk, WordPageFloats, useWordPageCount } from "@/components/editor/word-desk";

type PublisherPreviewProps = {
  html: string;
  text: string;
};

export function PublisherPreview({ html, text }: PublisherPreviewProps) {
  const content = html.trim() && html !== "<p></p>" ? html : null;
  const paragraphs = text
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
  const syncKey = content ?? paragraphs.join("\n\n");
  const { rootRef, pageCount } = useWordPageCount(true, syncKey);

  return (
    <WordDesk pageColor="#ffffff">
      <div
        ref={rootRef}
        className="publisher-preview word-with-pages text-justify text-black"
      >
        <div className="word-first-page-header" />
        <WordPageFloats pageCount={pageCount} />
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
