"use client";

import { BackToProfileButton } from "@/components/navigation/return-place";
import { TemplateAuraRomantica } from "@/components/author-site/template-aura-romantica";
import { TemplateEditorialClassico } from "@/components/author-site/template-editorial-classico";
import { TemplateProfissionalModerno } from "@/components/author-site/template-profissional-moderno";
import { TemplateVanguarda } from "@/components/author-site/template-vanguarda";
import { AuthorSiteInkScope } from "@/components/author-site/ink-scope";
import type { AuthorPageData } from "@/lib/author-site/page-data";

function ignoreChange(_patch: (current: AuthorPageData) => AuthorPageData) {}

export function AuthorSiteView({
  data,
  isEditing = false,
  onChange = ignoreChange,
  returnToProfile = null,
}: {
  data: AuthorPageData;
  isEditing?: boolean;
  onChange?: (patch: (current: AuthorPageData) => AuthorPageData) => void;
  returnToProfile?: string | null;
}) {
  return (
    <AuthorSiteInkScope data={data}>
      {returnToProfile ? <BackToProfileButton fallbackHref={returnToProfile} /> : null}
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
    </AuthorSiteInkScope>
  );
}
