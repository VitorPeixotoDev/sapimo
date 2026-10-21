import type { JSONContent } from "@tiptap/react";
import { pageDimensions, type PageSetup } from "@/lib/editor/page-setup";
import {
  SAPIENTE_NODE_NAME,
  STRUCTURE_SKELETON_NODE,
} from "@/lib/sapiente/constants";

export type PublisherChapterSource = {
  title: string;
  content: JSONContent;
};

type Align = "left" | "center" | "right" | "justify";

export type TextRun = {
  text: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
  hardBreak?: boolean;
};

export type ExportBlock =
  | {
      kind: "paragraph";
      align: Align;
      indent: boolean;
      inset: boolean;
      forceItalic: boolean;
      runs: TextRun[];
    }
  | { kind: "heading"; level: 1 | 2; runs: TextRun[] }
  | { kind: "scene" }
  | { kind: "page-break" };

const EMPTY_RUN: TextRun = {
  text: "",
  bold: false,
  italic: false,
  underline: false,
  strike: false,
};

export function publisherFileStem(title: string) {
  const cleaned = title
    .trim()
    .replace(/[\\/:*?"<>|]+/g, "")
    .replace(/\s+/g, " ")
    .slice(0, 80);
  return cleaned || "manuscrito";
}

export function publisherBlocks(chapters: PublisherChapterSource[]) {
  const includeTitles = chapters.length > 1;
  const blocks: ExportBlock[] = [];

  chapters.forEach((chapter, index) => {
    const body = blocksFromContent(chapter.content);
    const title = chapter.title.replace(/\s+/g, " ").trim();
    const startsWithSameTitle =
      body[0]?.kind === "heading" &&
      body[0].level === 1 &&
      title.length > 0 &&
      plainRuns(body[0].runs) === title.toLocaleLowerCase("pt-BR");
    const chapterBlocks: ExportBlock[] = [];

    if (includeTitles && title && !startsWithSameTitle) {
      chapterBlocks.push({
        kind: "heading",
        level: 1,
        runs: [{ ...EMPTY_RUN, text: title, bold: true }],
      });
    }
    chapterBlocks.push(...body);
    if (chapterBlocks.length === 0) return;
    if (blocks.length > 0 && index > 0) blocks.push({ kind: "page-break" });
    blocks.push(...chapterBlocks);
  });

  const compact = compactBreaks(blocks);
  if (compact.length > 0) return compact;
  return [
    paragraph("Ainda não há texto neste documento.", {
      align: "left",
      indent: false,
    }),
  ];
}

export function publisherPrintHtml(
  chapters: PublisherChapterSource[],
  pageSetup: PageSetup,
  title: string,
) {
  const page = pageDimensions(pageSetup);
  const header = pageSetup.header.trim();
  const headerRule = header
    ? `@top-center { content: ${cssString(header)}; font-family: "Times New Roman", Times, serif; font-size: 10pt; }`
    : "";
  const footerRule =
    pageSetup.footerMode === "none"
      ? ""
      : `@bottom-center { content: ${
          pageSetup.footerMode === "ofTotal"
            ? 'counter(page) " / " counter(pages)'
            : "counter(page)"
        }; font-family: "Times New Roman", Times, serif; font-size: 11pt; }`;

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>${escapeHtml(title.trim() || "Manuscrito")}</title>
<style>
@page {
  size: ${page.widthMm}mm ${page.heightMm}mm;
  margin: ${pageSetup.marginMm}mm;
  ${headerRule}
  ${footerRule}
}
${sharedDocumentCss(pageSetup.hyphenate)}
</style>
</head>
<body>
<article>
${blocksToHtml(publisherBlocks(chapters))}
</article>
</body>
</html>`;
}

export function publisherWordHtml(
  chapters: PublisherChapterSource[],
  pageSetup: PageSetup,
  title: string,
) {
  const page = pageDimensions(pageSetup);
  const header = pageSetup.header.trim();
  const footer =
    pageSetup.footerMode === "none"
      ? ""
      : `<div style="mso-element:footer" id="sapimo-footer"><p class="footer">${
          pageSetup.footerMode === "ofTotal"
            ? "<span style='mso-field-code:PAGE'></span> / <span style='mso-field-code:NUMPAGES'></span>"
            : "<span style='mso-field-code:PAGE'></span>"
        }</p></div>`;
  const headerHtml = header
    ? `<div style="mso-element:header" id="sapimo-header"><p class="header">${escapeHtml(header)}</p></div>`
    : "";

  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8">
<title>${escapeHtml(title.trim() || "Manuscrito")}</title>
<!--[if gte mso 9]>
<xml>
<w:WordDocument>
<w:View>Print</w:View>
<w:Zoom>100</w:Zoom>
</w:WordDocument>
</xml>
<![endif]-->
<style>
@page WordSection1 {
  size: ${page.widthMm}mm ${page.heightMm}mm;
  margin: ${pageSetup.marginMm}mm;
}
div.WordSection1 { page: WordSection1; }
${sharedDocumentCss(pageSetup.hyphenate)}
p.header, p.footer { text-align: center; text-indent: 0; font-size: 10pt; }
</style>
</head>
<body lang="pt-BR">
<div class="WordSection1">
${headerHtml}
${footer}
${blocksToHtml(publisherBlocks(chapters))}
</div>
</body>
</html>`;
}

export function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function downloadPublisherWord(html: string, filename: string) {
  downloadBlob(
    filename,
    new Blob(["\ufeff", html], { type: "application/msword" }),
  );
}

export function mountPrintFrame() {
  const iframe = document.createElement("iframe");
  iframe.title = "Impressão";
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);
  return iframe;
}

export function printPublisherHtml(frame: HTMLIFrameElement, html: string) {
  const win = frame.contentWindow;
  const doc = frame.contentDocument;
  if (!win || !doc) {
    frame.remove();
    throw new Error("Não foi possível abrir a impressão.");
  }
  doc.open();
  doc.write(html);
  doc.close();
  win.onafterprint = () => frame.remove();
  window.setTimeout(() => {
    win.focus();
    win.print();
  }, 200);
}

function sharedDocumentCss(hyphenate: boolean) {
  return `
body {
  margin: 0;
  color: #000;
  background: #fff;
  font-family: "Times New Roman", Times, serif;
  font-size: 12pt;
  line-height: 2;
  ${hyphenate ? "hyphens: auto; -webkit-hyphens: auto;" : ""}
}
p { margin: 0; text-align: justify; text-indent: 2em; orphans: 2; widows: 2; }
p.no-indent, h1, h2, .scene { text-indent: 0; }
p.left { text-align: left; }
p.center, h1, h2, .scene { text-align: center; }
p.right { text-align: right; }
p.inset { margin-left: 2em; margin-right: 2em; font-style: italic; text-indent: 0; }
h1 {
  font-size: 12pt;
  font-weight: 600;
  letter-spacing: 0.04em;
  margin: 2.25em 0 1.35em;
}
h1:first-child { margin-top: 0; }
h2 {
  font-size: 12pt;
  font-weight: 500;
  font-style: italic;
  margin: 1.85em 0 1.1em;
}
.scene { letter-spacing: 0.45em; margin: 1.75em 0; }
.page-break { page-break-before: always; break-before: page; height: 0; }
`;
}

function blocksToHtml(blocks: ExportBlock[]) {
  return blocks
    .map((block) => {
      if (block.kind === "page-break") return '<div class="page-break"></div>';
      if (block.kind === "scene") return '<p class="scene no-indent">* * *</p>';
      if (block.kind === "heading") {
        const tag = block.level === 1 ? "h1" : "h2";
        return `<${tag}>${runsToHtml(block.runs)}</${tag}>`;
      }
      const classes = [
        block.indent ? "" : "no-indent",
        block.align === "justify" ? "" : block.align,
        block.inset ? "inset" : "",
      ].filter(Boolean);
      const className = classes.length > 0 ? ` class="${classes.join(" ")}"` : "";
      const inner = runsToHtml(block.runs, block.forceItalic);
      return `<p${className}>${inner || "<br>"}</p>`;
    })
    .join("\n");
}

function runsToHtml(runs: TextRun[], forceItalic = false) {
  return runs
    .map((run) => {
      if (run.hardBreak) return "<br>";
      let html = escapeHtml(run.text);
      if (!html) return "";
      if (run.strike) html = `<s>${html}</s>`;
      if (run.underline) html = `<u>${html}</u>`;
      if (run.bold) html = `<strong>${html}</strong>`;
      if (run.italic || forceItalic) html = `<em>${html}</em>`;
      return html;
    })
    .join("");
}

function blocksFromContent(content: JSONContent) {
  return compactBreaks(walkNode(content));
}

function walkNode(node: JSONContent | undefined): ExportBlock[] {
  if (!node) return [];
  if (node.type === SAPIENTE_NODE_NAME || node.type === STRUCTURE_SKELETON_NODE) {
    return [];
  }
  if (node.type === "doc") return walkNodes(node.content);
  if (node.type === "paragraph") return [paragraphFromNode(node)];
  if (node.type === "heading") {
    const level = node.attrs?.level === 2 ? 2 : 1;
    return [{ kind: "heading", level, runs: inlineRuns(node.content) }];
  }
  if (node.type === "blockquote") {
    return walkNodes(node.content).map((block) => {
      if (block.kind !== "paragraph") return block;
      return { ...block, indent: false, inset: true, forceItalic: true };
    });
  }
  if (node.type === "sceneBreak") return [{ kind: "scene" }];
  if (node.type === "pageBreak") return [{ kind: "page-break" }];
  if (node.type === "bulletList" || node.type === "orderedList") {
    return walkList(node, node.type === "orderedList");
  }
  if (node.type === "horizontalRule") {
    return [paragraph("—————", { align: "center", indent: false })];
  }
  if (node.content?.length) return walkNodes(node.content);
  return [];
}

function walkNodes(nodes: JSONContent[] | undefined) {
  const blocks: ExportBlock[] = [];
  for (const node of nodes ?? []) blocks.push(...walkNode(node));
  return blocks;
}

function walkList(node: JSONContent, ordered: boolean) {
  const blocks: ExportBlock[] = [];
  const start = typeof node.attrs?.start === "number" ? node.attrs.start : 1;
  let index = start;
  for (const item of node.content ?? []) {
    if (item.type !== "listItem") continue;
    const prefix = ordered ? `${index}. ` : "• ";
    index += 1;
    let prefixed = false;
    for (const child of item.content ?? []) {
      const children = walkNode(child);
      if (!prefixed) {
        const paragraphIndex = children.findIndex((block) => block.kind === "paragraph");
        const target = children[paragraphIndex];
        if (target?.kind === "paragraph") {
          children[paragraphIndex] = {
            ...target,
            indent: false,
            runs: [{ ...EMPTY_RUN, text: prefix }, ...target.runs],
          };
          prefixed = true;
        }
      }
      blocks.push(...children);
    }
  }
  return blocks;
}

function paragraphFromNode(node: JSONContent): ExportBlock {
  const align = readAlign(node);
  return {
    kind: "paragraph",
    align,
    indent: align === "left" || align === "justify",
    inset: false,
    forceItalic: false,
    runs: inlineRuns(node.content),
  };
}

function paragraph(
  text: string,
  options: { align: Align; indent: boolean },
): ExportBlock {
  return {
    kind: "paragraph",
    align: options.align,
    indent: options.indent,
    inset: false,
    forceItalic: false,
    runs: [{ ...EMPTY_RUN, text }],
  };
}

function readAlign(node: JSONContent): Align {
  const value = node.attrs?.textAlign;
  if (value === "left" || value === "center" || value === "right" || value === "justify") {
    return value;
  }
  return "justify";
}

function inlineRuns(nodes: JSONContent[] | undefined): TextRun[] {
  const runs: TextRun[] = [];
  for (const node of nodes ?? []) {
    if (node.type === "hardBreak") {
      runs.push({ ...EMPTY_RUN, hardBreak: true });
      continue;
    }
    if (node.type === "text") {
      if (!node.text) continue;
      runs.push({ ...EMPTY_RUN, text: node.text, ...readMarks(node) });
      continue;
    }
    if (node.type === SAPIENTE_NODE_NAME || node.type === STRUCTURE_SKELETON_NODE) {
      continue;
    }
    if (node.content?.length) runs.push(...inlineRuns(node.content));
  }
  return runs;
}

function readMarks(node: JSONContent) {
  let bold = false;
  let italic = false;
  let underline = false;
  let strike = false;
  for (const mark of node.marks ?? []) {
    if (mark.type === "bold") bold = true;
    if (mark.type === "italic") italic = true;
    if (mark.type === "underline") underline = true;
    if (mark.type === "strike") strike = true;
  }
  return { bold, italic, underline, strike };
}

function plainRuns(runs: TextRun[]) {
  return runs
    .map((run) => run.text)
    .join("")
    .replace(/\s+/g, " ")
    .trim()
    .toLocaleLowerCase("pt-BR");
}

function compactBreaks(blocks: ExportBlock[]) {
  const compact: ExportBlock[] = [];
  for (const block of blocks) {
    if (block.kind !== "page-break") {
      compact.push(block);
      continue;
    }
    if (compact.length === 0 || compact[compact.length - 1]?.kind === "page-break") continue;
    compact.push(block);
  }
  while (compact[compact.length - 1]?.kind === "page-break") compact.pop();
  return compact;
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function cssString(value: string) {
  const clean = value.replace(/[\r\n]+/g, " ").replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  return `"${clean}"`;
}
