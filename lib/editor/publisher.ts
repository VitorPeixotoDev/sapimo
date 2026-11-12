const SAPIENTE_ASIDE =
  /<aside\b[^>]*(?:data-type="sapiente-briefing"|data-type="structure-skeleton"|class="[^"]*\b(?:sapiente-briefing|structure-skeleton)\b[^"]*")[^>]*>[\s\S]*?<\/aside>/gi;
const ANNOTATION_MARK =
  /<mark\b[^>]*\bclass="[^"]*\bannotation-mark\b[^"]*"[^>]*>([\s\S]*?)<\/mark>/gi;

export function toPublisherHtml(html: string) {
  let next = html.replace(SAPIENTE_ASIDE, "");
  let previous = "";
  while (previous !== next) {
    previous = next;
    next = next.replace(ANNOTATION_MARK, "$1");
  }
  return next.replace(/<p\b([^>]*)>\s*<\/p>/gi, "<p$1><br></p>").trim();
}
