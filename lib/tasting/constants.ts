export const MAX_TASTING_WORDS = 5000;
export const MAX_TASTING_SYNOPSIS_CHARS = 500;
export const MAX_TASTING_BETA_READERS = 10;

export function tastingBundleChapterId(manuscriptId: string) {
  return `tasting-bundle:${manuscriptId}`;
}

export function tastingPassageChapterId(manuscriptId: string) {
  return `tasting-passage:${manuscriptId}`;
}

export function isTastingPassageChapter(chapterId: string) {
  return chapterId.startsWith("tasting-passage:");
}
export const TASTING_EXCERPT_WORDS = 48;
export const MAX_TASTING_PASSAGE_COMMENT = 2000;
export const MAX_TASTING_FINAL_COMMENT = 5000;
export const MIN_TASTING_QUOTE = 4;
export const MAX_TASTING_QUOTE = 800;
