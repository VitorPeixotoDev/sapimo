import { isLookupTerm } from "@/lib/lexicon/normalize";
import { lookupLexicon } from "@/lib/lexicon/lookup";

export async function GET(request: Request) {
  const word = new URL(request.url).searchParams.get("q")?.trim() ?? "";

  if (!isLookupTerm(word)) {
    return Response.json(
      { ok: false, error: "Selecione uma palavra válida." },
      { status: 400 },
    );
  }

  const result = await lookupLexicon(word);
  return Response.json(result);
}
