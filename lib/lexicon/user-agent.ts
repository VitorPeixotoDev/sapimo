export const LEXICON_USER_AGENT =
  "SAPIMO/0.1 (https://github.com/; editor-lexical-lookup) Next.js";

export function lexiconHeaders(extra?: HeadersInit): Headers {
  const headers = new Headers(extra);
  headers.set("User-Agent", LEXICON_USER_AGENT);
  headers.set("Api-User-Agent", LEXICON_USER_AGENT);
  headers.set("Accept", "application/json, text/html;q=0.8, */*;q=0.5");
  return headers;
}
