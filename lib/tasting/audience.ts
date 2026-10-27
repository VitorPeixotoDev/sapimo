import { MAX_TASTING_BETA_READERS } from "@/lib/tasting/constants";

export const tastingAudiences = ["public", "beta"] as const;

export type TastingAudience = (typeof tastingAudiences)[number];

export type TastingRelease =
  | { audience: "public" }
  | { audience: "beta"; readerIds: string[] };

export type TastingPublishInput = {
  synopsis: string;
  release: TastingRelease;
};

export function uniqueReaderIds(ids: string[]) {
  return [...new Set(ids.map((id) => id.trim()).filter(Boolean))];
}

export function tastingReleaseShapeIssue(release: TastingRelease) {
  if (release.audience === "public") return null;
  const ids = uniqueReaderIds(release.readerIds);
  if (ids.length === 0) return "Escolha ao menos um Leitor Beta.";
  if (ids.length > MAX_TASTING_BETA_READERS) {
    return `Cada texto aceita no máximo ${MAX_TASTING_BETA_READERS} leitores beta.`;
  }
  return null;
}
