"use client";

import { AuthorShareButton } from "@/components/author-site/author-share-button";
import { AuthorSiteFooter } from "@/components/author-site/author-site-footer";
import { ReaderComments } from "@/components/author-site/reader-comments";
import { BackToProfileButton } from "@/components/navigation/return-place";
import { authorSiteDisplayName } from "@/lib/author-site/portrait";
import { TemplateAuraRomantica } from "@/components/author-site/template-aura-romantica";
import { TemplateEditorialClassico } from "@/components/author-site/template-editorial-classico";
import { TemplateProfissionalModerno } from "@/components/author-site/template-profissional-moderno";
import { TemplateVanguarda } from "@/components/author-site/template-vanguarda";
import { AuthorSiteInkScope } from "@/components/author-site/ink-scope";
import type { ReaderComment } from "@/lib/author-site/reader-comments";
import type { AuthorPageData } from "@/lib/author-site/page-data";

function ignoreChange(_patch: (current: AuthorPageData) => AuthorPageData) {}

export function AuthorSiteView({
  data,
  isEditing = false,
  onChange = ignoreChange,
  returnToProfile = null,
  sharePath = null,
  comments = [],
}: {
  data: AuthorPageData;
  isEditing?: boolean;
  onChange?: (patch: (current: AuthorPageData) => AuthorPageData) => void;
  returnToProfile?: string | null;
  sharePath?: string | null;
  comments?: ReaderComment[];
}) {
  return (
    <AuthorSiteInkScope data={data}>
      {returnToProfile ? <BackToProfileButton fallbackHref={returnToProfile} /> : null}
      {!isEditing && sharePath ? (
        <AuthorShareButton
          href={sharePath}
          name={authorSiteDisplayName(data)}
          label="Compartilhar"
          className="fixed top-[max(0.75rem,env(safe-area-inset-top))] right-3 z-50 border-black/10 bg-white/90 text-neutral-900 shadow-sm backdrop-blur-md md:top-8 md:right-8"
        />
      ) : null}
      {data.templateId === "vanguarda" ? (
        <TemplateVanguarda
          data={data}
          isEditing={isEditing}
          onChange={onChange}
        />
      ) : data.templateId === "profissional-moderno" ? (
        <TemplateProfissionalModerno
          data={data}
          isEditing={isEditing}
          onChange={onChange}
        />
      ) : data.templateId === "aura-romantica" ? (
        <TemplateAuraRomantica
          data={data}
          isEditing={isEditing}
          onChange={onChange}
        />
      ) : (
        <TemplateEditorialClassico
          data={data}
          isEditing={isEditing}
          onChange={onChange}
        />
      )}
      <ReaderComments comments={comments} theme={data.theme} />
      <AuthorSiteFooter />
    </AuthorSiteInkScope>
  );
}
