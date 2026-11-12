import type { JSONContent } from "@tiptap/react";
import type { PageSetup } from "@/lib/editor/page-setup";
import {
  SAPIENTE_NODE_NAME,
  STRUCTURE_SKELETON_NODE,
} from "@/lib/sapiente/constants";

export type PublisherChapterSource = {
  title: string;
  content: JSONContent;
};

type Align = "left" | "center" | "right" | "justify";

export const PUBLISHER_BODY_PT = 12;
export const PUBLISHER_LEADING = 1.3;
export const PUBLISHER_INDENT_EM = 1.5;
export const PUBLISHER_PAGE_WIDTH_MM = 140;
export const PUBLISHER_PAGE_HEIGHT_MM = 210;
export const PUBLISHER_MARGIN_MM = 16;

export function publisherSheet() {
  return {
    widthMm: PUBLISHER_PAGE_WIDTH_MM,
    heightMm: PUBLISHER_PAGE_HEIGHT_MM,
    marginMm: PUBLISHER_MARGIN_MM,
    width: `${PUBLISHER_PAGE_WIDTH_MM}mm`,
    height: `${PUBLISHER_PAGE_HEIGHT_MM}mm`,
    margin: `${PUBLISHER_MARGIN_MM}mm`,
  };
}

const FONT_SIZE_RE = /^(\d+(?:\.\d+)?)(pt|px|rem|em)$/;

export type TextRun = {
  text: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
  fontSize: string | null;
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
  fontSize: null,
};

export function publisherFontSize(value: unknown) {
  if (typeof value !== "string") return null;
  const size = value.trim();
  return FONT_SIZE_RE.test(size) ? size : null;
}

export function publisherFontSizePt(value: string | null | undefined, fallback = 12) {
  const size = publisherFontSize(value);
  if (!size) return fallback;
  const match = FONT_SIZE_RE.exec(size);
  if (!match) return fallback;
  const amount = Number(match[1]);
  if (!Number.isFinite(amount) || amount <= 0) return fallback;
  if (match[2] === "pt") return amount;
  if (match[2] === "px") return amount * 0.75;
  return amount * fallback;
}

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
  const page = publisherSheet();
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
  margin: ${page.marginMm}mm;
  ${headerRule}
  ${footerRule}
}
${sharedDocumentCss()}
</style>
</head>
<body>
<article>
${blocksToHtml(publisherBlocks(chapters))}
</article>
</body>
</html>`;
}

export function publisherWordDocument(
  chapters: PublisherChapterSource[],
  pageSetup: PageSetup,
  title: string,
) {
  const page = publisherSheet();
  const margin = twipMm(page.marginMm);
  const header = pageSetup.header.trim();
  const headerRtf = header
    ? `{\\header\\pard\\plain\\f0\\lang1046\\fs20\\qc\\fi0\\sb0\\sa0 ${rtfText(header)}\\par}`
    : "";
  const footerRtf =
    pageSetup.footerMode === "none"
      ? ""
      : `{\\footer\\pard\\plain\\f0\\lang1046\\fs20\\qc\\fi0\\sb0\\sa0 ${
          pageSetup.footerMode === "ofTotal"
            ? "{\\field{\\*\\fldinst PAGE}} / {\\field{\\*\\fldinst NUMPAGES}}"
            : "{\\field{\\*\\fldinst PAGE}}"
        }\\par}`;
  const body = blocksToRtf(publisherBlocks(chapters));

  return [
    "{\\rtf1\\ansi\\ansicpg1252\\deff0\\deflang1046",
    "{\\fonttbl{\\f0\\froman\\fcharset0 Times New Roman;}}",
    `{\\info{\\title ${rtfText(title.trim() || "Manuscrito")}}}`,
    `\\paperw${twipMm(page.widthMm)}\\paperh${twipMm(page.heightMm)}`,
    `\\margl${margin}\\margr${margin}\\margt${margin}\\margb${margin}`,
    "\\widowctrl\\hyphauto1\\hyphcaps0",
    headerRtf,
    footerRtf,
    body,
    "}",
  ]
    .filter(Boolean)
    .join("\n");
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

export function downloadPublisherWord(document: string, filename: string) {
  downloadBlob(filename, new Blob([document], { type: "application/msword" }));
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

function sharedDocumentCss() {
  return `
body {
  margin: 0;
  color: #000;
  background: #fff;
  font-family: "Times New Roman", Times, serif;
  font-size: ${PUBLISHER_BODY_PT}pt;
  line-height: ${PUBLISHER_LEADING};
  hyphens: auto;
  -webkit-hyphens: auto;
}
p { margin: 0; text-align: justify; text-indent: ${PUBLISHER_INDENT_EM}em; orphans: 2; widows: 2; }
strong, b { font-weight: 700; }
p.no-indent, h1, h2, .scene { text-indent: 0; }
p.left { text-align: left; }
p.center, h1, h2, .scene { text-align: center; }
p.right { text-align: right; }
p.inset { margin-left: 2em; margin-right: 2em; font-style: italic; text-indent: 0; }
h1 {
  font-size: ${PUBLISHER_BODY_PT}pt;
  font-weight: 600;
  letter-spacing: 0.04em;
  margin: 2.25em 0 1.35em;
}
h1:first-child { margin-top: 0; }
h2 {
  font-size: ${PUBLISHER_BODY_PT}pt;
  font-weight: 500;
  font-style: italic;
  margin: 1.85em 0 1.1em;
}
.scene { letter-spacing: 0.45em; margin: 1.75em 0; }
.page-break { page-break-before: always; break-before: page; height: 0; }
`;
}

function blocksToRtf(blocks: ExportBlock[]) {
  return blocks
    .map((block, index) => {
      if (block.kind === "page-break") return "\\page";
      if (block.kind === "scene") {
        return `${rtfParagraph({
          align: "center",
          indent: false,
          inset: false,
          before: twipPt(PUBLISHER_BODY_PT * 1.75),
          after: twipPt(PUBLISHER_BODY_PT * 1.75),
          runs: [],
          extra: "\\expnd22\\expndtw110",
        })} ${rtfText("* * *")}\\par`;
      }
      if (block.kind === "heading") {
        const before =
          index === 0
            ? 0
            : twipPt(PUBLISHER_BODY_PT * (block.level === 1 ? 2.25 : 1.85));
        const after = twipPt(PUBLISHER_BODY_PT * (block.level === 1 ? 1.35 : 1.1));
        return `${rtfParagraph({
          align: "center",
          indent: false,
          inset: false,
          before,
          after,
          runs: block.runs,
          extra: block.level === 1 ? "\\b" : "\\i",
        })} ${runsToRtf(block.runs, block.level === 2)}\\par`;
      }
      return `${rtfParagraph({
        align: block.align,
        indent: block.indent,
        inset: block.inset,
        before: 0,
        after: 0,
        runs: block.runs,
        extra: block.forceItalic ? "\\i" : "",
      })} ${runsToRtf(block.runs, block.forceItalic) || "\\~"}\\par`;
    })
    .join("\n");
}

function rtfParagraph(options: {
  align: Align;
  indent: boolean;
  inset: boolean;
  before: number;
  after: number;
  runs: TextRun[];
  extra?: string;
}) {
  const indent = options.indent ? twipPt(PUBLISHER_BODY_PT * PUBLISHER_INDENT_EM) : 0;
  const inset = options.inset ? twipPt(PUBLISHER_BODY_PT * 2) : 0;
  return [
    "\\pard\\plain\\f0\\lang1046",
    `\\fs${Math.round(PUBLISHER_BODY_PT * 2)}`,
    `\\sb${options.before}\\sa${options.after}`,
    `\\sl${leadingTwip(options.runs)}\\slmult0`,
    rtfAlign(options.align),
    `\\fi${indent}`,
    inset > 0 ? `\\li${inset}\\ri${inset}` : "",
    options.extra ?? "",
  ]
    .filter(Boolean)
    .join("");
}

function leadingTwip(runs: TextRun[]) {
  let largest = PUBLISHER_BODY_PT;
  for (const run of runs) {
    if (run.hardBreak) continue;
    largest = Math.max(largest, publisherFontSizePt(run.fontSize, PUBLISHER_BODY_PT));
  }
  return twipPt(largest * PUBLISHER_LEADING);
}

function rtfAlign(align: Align) {
  if (align === "center") return "\\qc";
  if (align === "right") return "\\qr";
  if (align === "left") return "\\ql";
  return "\\qj";
}

function runsToRtf(runs: TextRun[], forceItalic = false) {
  return runs
    .map((run) => {
      if (run.hardBreak) return "\\line ";
      if (!run.text) return "";
      const size = publisherFontSizePt(run.fontSize, PUBLISHER_BODY_PT);
      const toggles = [
        `\\fs${Math.max(2, Math.round(size * 2))}`,
        run.bold ? "\\b" : "",
        run.italic || forceItalic ? "\\i" : "",
        run.underline ? "\\ul" : "",
        run.strike ? "\\strike" : "",
      ]
        .filter(Boolean)
        .join("");
      return `{${toggles} ${rtfText(run.text)}}`;
    })
    .join("");
}

function rtfText(value: string) {
  let out = "";
  for (const char of value) {
    const code = char.codePointAt(0) ?? 0;
    if (char === "\\") out += "\\\\";
    else if (char === "{") out += "\\{";
    else if (char === "}") out += "\\}";
    else if (char === "\n") out += "\\line ";
    else if (char === "\t") out += "\\tab ";
    else if (code < 128) out += char;
    else if (code <= 0xffff) out += `\\u${code > 32767 ? code - 65536 : code}?`;
    else {
      const pair = code - 0x10000;
      const high = 0xd800 + (pair >> 10);
      const low = 0xdc00 + (pair & 0x3ff);
      out += `\\u${high > 32767 ? high - 65536 : high}?\\u${low > 32767 ? low - 65536 : low}?`;
    }
  }
  return out;
}

function twipPt(pt: number) {
  return Math.round(pt * 20);
}

function twipMm(mm: number) {
  return Math.round((mm * 1440) / 25.4);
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
      if (run.fontSize) html = `<span style="font-size: ${run.fontSize}">${html}</span>`;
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
  let fontSize: string | null = null;
  for (const mark of node.marks ?? []) {
    if (mark.type === "bold") bold = true;
    if (mark.type === "italic") italic = true;
    if (mark.type === "underline") underline = true;
    if (mark.type === "strike") strike = true;
    if (mark.type === "textStyle") fontSize = publisherFontSize(mark.attrs?.fontSize) ?? fontSize;
  }
  return { bold, italic, underline, strike, fontSize };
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
