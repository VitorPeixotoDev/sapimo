export type DalpSense = {
  grammar?: string;
  definitions: string[];
  etymology?: string;
};

export type WiktionarySense = {
  pos: string;
  definitions: string[];
};

export type WordnetSynset = {
  id: string;
  pos: string;
  synonyms: string[];
};

export type LexiconSourceResult<T> = {
  ok: boolean;
  error?: string;
  data?: T;
};

export type LexiconResponse = {
  query: string;
  dalp: LexiconSourceResult<DalpSense[]>;
  wiktionary: LexiconSourceResult<WiktionarySense[]>;
  wordnet: LexiconSourceResult<WordnetSynset[]>;
};
