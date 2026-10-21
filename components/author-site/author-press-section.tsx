"use client";

import { PressClippings } from "@/components/author-site/press-clippings";
import { InlineText } from "@/components/author-site/inline-edit";
import { SectionGate } from "@/components/author-site/section-gate";
import type { AuthorPageData } from "@/lib/author-site/page-data";
import { MOBILE_ON_DARK } from "@/lib/author-site/contrast";
import { cn } from "@/lib/utils";

const darkHover = "hover:bg-white/10";

export function AuthorPressSection({
  data,
  isEditing,
  onChange,
}: {
  data: AuthorPageData;
  isEditing: boolean;
  onChange: (patch: (current: AuthorPageData) => AuthorPageData) => void;
}) {
  return (
    <SectionGate
      section="imprensa"
      label="Imprensa"
      data={data}
      isEditing={isEditing}
      onChange={onChange}
    >
      <section
        id="imprensa"
        data-ink="dark"
        className={cn(
          "relative mt-24 scroll-mt-20 overflow-hidden px-4 py-24 text-white",
          data.theme.darkColor,
          MOBILE_ON_DARK,
        )}
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.28) 1px, transparent 0)",
            backgroundSize: "22px 22px",
          }}
        />
        <div className="relative mx-auto max-w-6xl text-center">
          <div className="mx-auto max-w-4xl">
            <h3 className="mb-12 text-xl font-bold tracking-widest uppercase">
              Na Imprensa
            </h3>
            <div className="relative border border-white/30 p-12 md:p-16">
              <InlineText
                as="p"
                value={data.press.quote}
                isEditing={isEditing}
                hoverClass={darkHover}
                className="mb-8 text-xl leading-relaxed italic md:text-2xl"
                onChange={(quote) =>
                  onChange((current) => ({
                    ...current,
                    press: { ...current.press, quote },
                  }))
                }
              />
              <InlineText
                as="p"
                value={data.press.author}
                isEditing={isEditing}
                singleLine
                hoverClass={darkHover}
                className="text-sm font-bold tracking-widest uppercase"
                onChange={(author) =>
                  onChange((current) => ({
                    ...current,
                    press: { ...current.press, author },
                  }))
                }
              />
              <InlineText
                as="p"
                value={data.press.vehicle}
                isEditing={isEditing}
                singleLine
                hoverClass={darkHover}
                className="text-xs opacity-70"
                onChange={(vehicle) =>
                  onChange((current) => ({
                    ...current,
                    press: { ...current.press, vehicle },
                  }))
                }
              />
            </div>
          </div>
          <PressClippings data={data} isEditing={isEditing} onChange={onChange} />
        </div>
      </section>
    </SectionGate>
  );
}
