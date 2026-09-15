export type SpellcheckRequest =
  | { id: number; type: "check"; words: string[] }
  | { id: number; type: "suggest"; word: string; limit?: number };

export type SpellcheckResponse =
  | { id: number; type: "ready" }
  | { id: number; type: "check"; misspelled: string[] }
  | { id: number; type: "suggest"; suggestions: string[] }
  | { id: number; type: "error"; message: string };
