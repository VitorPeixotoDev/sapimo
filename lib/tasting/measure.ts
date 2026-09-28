import type { JSONContent } from "@tiptap/react";
import { countCharacters, countWords } from "@/lib/editor/text";
import { MAX_TASTING_WORDS } from "@/lib/tasting/constants";
import { truncateJsonContent } from "@/lib/tasting/content";

export type TastingMeasure = {
  characters: number;
  words: number;
  publishableCharacters: number;
  fitsEntirely: boolean;
};

export function measureTastingChapter(content: JSONContent): TastingMeasure {
  const characters = countCharacters(content).withSpaces;
  const words = countWords(content);

  if (words <= 0) {
    return {
      characters,
      words: 0,
      publishableCharacters: 0,
      fitsEntirely: false,
    };
  }

  if (words <= MAX_TASTING_WORDS) {
    return {
      characters,
      words,
      publishableCharacters: characters,
      fitsEntirely: true,
    };
  }

  const truncated = truncateJsonContent(content, MAX_TASTING_WORDS);
  return {
    characters,
    words,
    publishableCharacters: countCharacters(truncated.content).withSpaces,
    fitsEntirely: false,
  };
}
