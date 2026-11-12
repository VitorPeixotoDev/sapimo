import { jsPDF } from "jspdf";
import { formatPageFooter, type PageSetup } from "@/lib/editor/page-setup";
import {
  downloadBlob,
  PUBLISHER_BODY_PT,
  PUBLISHER_INDENT_EM,
  PUBLISHER_LEADING,
  publisherFontSizePt,
  publisherSheet,
  type ExportBlock,
  type TextRun,
} from "@/lib/editor/publisher-export";

const PT_TO_MM = 25.4 / 72;
const BODY_PT = PUBLISHER_BODY_PT;
const LINE_MM = BODY_PT * PUBLISHER_LEADING * PT_TO_MM;
const INDENT_MM = BODY_PT * PUBLISHER_INDENT_EM * PT_TO_MM;

type PdfToken = TextRun & {
  width: number;
  space: boolean;
  size: number;
};

type PdfOp =
  | {
      t: "text";
      x: number;
      y: number;
      text: string;
      bold: boolean;
      italic: boolean;
      size: number;
    }
  | { t: "line"; x1: number; y1: number; x2: number; y2: number };

type PdfPage = { ops: PdfOp[] };

export function downloadPublisherPdf(
  blocks: ExportBlock[],
  pageSetup: PageSetup,
  title: string,
  filename: string,
) {
  const bytes = renderPublisherPdf(blocks, pageSetup, title);
  downloadBlob(filename, new Blob([Uint8Array.from(bytes)], { type: "application/pdf" }));
}

export function renderPublisherPdf(blocks: ExportBlock[], pageSetup: PageSetup, title: string) {
  const page = publisherSheet();
  const doc = new jsPDF({
    unit: "mm",
    format: [page.widthMm, page.heightMm],
    compress: true,
  });
  doc.setProperties({
    title: title.trim() || "Manuscrito",
    creator: "SAPIMO",
  });

  const measure = (text: string, bold: boolean, italic: boolean, size = BODY_PT) => {
    doc.setFont("times", fontStyle(bold, italic));
    doc.setFontSize(size);
    return doc.getTextWidth(pdfSafe(text));
  };

  const contentWidth = page.widthMm - page.marginMm * 2;
  const textMargin = page.marginMm;
  const startBaseline = page.marginMm + BODY_PT * PT_TO_MM;
  const bottom = page.heightMm - page.marginMm;
  const pages: PdfPage[] = [{ ops: [] }];
  let current = pages[0]!;
  let y = startBaseline;

  function newPage() {
    if (current.ops.length === 0) {
      y = startBaseline;
      return;
    }
    current = { ops: [] };
    pages.push(current);
    y = startBaseline;
  }

  function placeLine(draw: (baseline: number) => void, step = LINE_MM) {
    if (y > bottom) newPage();
    draw(y);
    y += step;
  }

  for (const block of blocks) {
    if (block.kind === "page-break") {
      newPage();
      continue;
    }
    if (block.kind === "scene") {
      placeLine((baseline) => drawTracked(current, "* * *", baseline, contentWidth, textMargin, measure));
      continue;
    }
    if (block.kind === "heading") {
      if (y > startBaseline + 0.5) y += LINE_MM * 0.45;
      drawWrapped(block.runs, {
        align: "center",
        indent: false,
        inset: false,
        forceBold: block.level === 1,
        forceItalic: block.level === 2,
        measure,
        contentWidth,
        margin: textMargin,
        placeLine,
        page: () => current,
      });
      y += LINE_MM * 0.2;
      continue;
    }
    drawWrapped(block.runs, {
      align: block.align,
      indent: block.indent,
      inset: block.inset,
      forceBold: false,
      forceItalic: block.forceItalic,
      measure,
      contentWidth,
      margin: textMargin,
      placeLine,
      page: () => current,
    });
  }

  if (pages.length > 1 && pages[pages.length - 1]?.ops.length === 0) pages.pop();
  if (pages.length === 0) pages.push({ ops: [] });

  pages.forEach((sheet, index) => {
    if (index > 0) doc.addPage([page.widthMm, page.heightMm]);
    if (pageSetup.header.trim()) {
      drawPlain(
        doc,
        pageSetup.header.trim(),
        page.widthMm / 2,
        Math.max(8, page.marginMm * 0.45),
        10,
        "center",
      );
    }
    const footer = formatPageFooter(index + 1, pages.length, pageSetup.footerMode);
    if (footer) {
      drawPlain(
        doc,
        footer,
        page.widthMm / 2,
        page.heightMm - Math.max(6, page.marginMm * 0.38),
        10,
        "center",
      );
    }
    for (const op of sheet.ops) {
      if (op.t === "line") {
        doc.setDrawColor(0);
        doc.setLineWidth(0.15);
        doc.line(op.x1, op.y1, op.x2, op.y2);
        continue;
      }
      doc.setFont("times", fontStyle(op.bold, op.italic));
      doc.setFontSize(op.size);
      doc.setTextColor(0);
      doc.text(pdfSafe(op.text), op.x, op.y);
    }
  });

  return new Uint8Array(doc.output("arraybuffer"));
}

function drawWrapped(
  runs: TextRun[],
  options: {
    align: "left" | "center" | "right" | "justify";
    indent: boolean;
    inset: boolean;
    forceBold: boolean;
    forceItalic: boolean;
    measure: (text: string, bold: boolean, italic: boolean, size?: number) => number;
    contentWidth: number;
    margin: number;
    placeLine: (draw: (baseline: number) => void, step?: number) => void;
    page: () => PdfPage;
  },
) {
  const tokens = tokenize(runs, options);
  const lines: PdfToken[][] = [];
  let line: PdfToken[] = [];
  let width = 0;

  const limitFor = (first: boolean) =>
    options.contentWidth - (options.inset ? INDENT_MM * 2 : 0) - (first && options.indent ? INDENT_MM : 0);

  function commit() {
    lines.push(line);
    line = [];
    width = 0;
  }

  for (const token of tokens) {
    if (token.hardBreak) {
      commit();
      continue;
    }
    const parts = splitWide(token, limitFor(lines.length === 0 && line.length === 0), options.measure);
    for (const part of parts) {
      const limit = limitFor(lines.length === 0 && line.length === 0);
      if (line.length > 0 && width + part.width > limit + 0.05) commit();
      line.push(part);
      width += part.width;
    }
  }
  if (line.length > 0 || lines.length === 0) commit();

  lines.forEach((tokensInLine, index) => {
    const first = index === 0;
    const last = index === lines.length - 1;
    const inset = options.inset ? INDENT_MM : 0;
    const indent = first && options.indent ? INDENT_MM : 0;
    const available = options.contentWidth - inset * 2 - indent;
    const contentWidth = tokensInLine.reduce((sum, token) => sum + token.width, 0);
    const spaces = tokensInLine.filter((token) => token.space);
    const justify =
      options.align === "justify" &&
      !last &&
      spaces.length > 0 &&
      contentWidth > available * 0.55;
    const extra = justify ? (available - contentWidth) / spaces.length : 0;
    let x = options.margin + inset + indent;
    if (!justify && options.align === "center") {
      x = options.margin + inset + (options.contentWidth - inset * 2 - contentWidth) / 2;
    } else if (!justify && options.align === "right") {
      x = options.margin + options.contentWidth - inset - contentWidth;
    }

    const step = tokensInLine.reduce(
      (largest, token) => Math.max(largest, token.size * PUBLISHER_LEADING * PT_TO_MM),
      LINE_MM,
    );
    options.placeLine((baseline) => {
      const sheet = options.page();
      for (const token of tokensInLine) {
        if (!token.space && token.text) {
          sheet.ops.push({
            t: "text",
            x,
            y: baseline,
            text: token.text,
            bold: token.bold || options.forceBold,
            italic: token.italic || options.forceItalic,
            size: token.size,
          });
          if (token.underline) {
            sheet.ops.push({
              t: "line",
              x1: x,
              y1: baseline + 0.6,
              x2: x + token.width,
              y2: baseline + 0.6,
            });
          }
          if (token.strike) {
            const strikeY = baseline - token.size * PT_TO_MM * 0.28;
            sheet.ops.push({
              t: "line",
              x1: x,
              y1: strikeY,
              x2: x + token.width,
              y2: strikeY,
            });
          }
        }
        x += token.width + (token.space && justify ? extra : 0);
      }
    }, step);
  });
}

function drawTracked(
  sheet: PdfPage,
  text: string,
  baseline: number,
  contentWidth: number,
  margin: number,
  measure: (text: string, bold: boolean, italic: boolean) => number,
) {
  const tracking = 1.6;
  const chars = [...text];
  const widths = chars.map((char) => measure(char, false, false));
  const total = widths.reduce((sum, width) => sum + width, 0) + tracking * Math.max(0, chars.length - 1);
  let x = margin + (contentWidth - total) / 2;
  chars.forEach((char, index) => {
    sheet.ops.push({
      t: "text",
      x,
      y: baseline,
      text: char,
      bold: false,
      italic: false,
      size: BODY_PT,
    });
    x += (widths[index] ?? 0) + tracking;
  });
}

function drawPlain(
  doc: jsPDF,
  text: string,
  x: number,
  y: number,
  size: number,
  align: "center",
) {
  doc.setFont("times", "normal");
  doc.setFontSize(size);
  doc.setTextColor(0);
  doc.text(pdfSafe(text), x, y, { align });
}

function tokenize(
  runs: TextRun[],
  options: {
    forceBold: boolean;
    forceItalic: boolean;
    measure: (text: string, bold: boolean, italic: boolean, size?: number) => number;
  },
) {
  const tokens: PdfToken[] = [];
  for (const run of runs) {
    const size = publisherFontSizePt(run.fontSize, BODY_PT);
    if (run.hardBreak) {
      tokens.push({ ...run, text: "", width: 0, space: false, size });
      continue;
    }
    const bold = run.bold || options.forceBold;
    const italic = run.italic || options.forceItalic;
    for (const part of run.text.split(/(\s+)/)) {
      if (!part) continue;
      const space = /^\s+$/.test(part);
      tokens.push({
        ...run,
        text: space ? " " : part,
        bold,
        italic,
        size,
        width: measureToken(space ? " " : part, bold, italic, size, options.measure),
        space,
      });
    }
  }
  return tokens;
}

function measureToken(
  text: string,
  bold: boolean,
  italic: boolean,
  size: number,
  measure: (text: string, bold: boolean, italic: boolean, size?: number) => number,
) {
  const width = measure(text, bold, italic, size);
  return Number.isFinite(width) ? width : 0;
}

function splitWide(
  token: PdfToken,
  maxWidth: number,
  measure: (text: string, bold: boolean, italic: boolean, size?: number) => number,
) {
  if (token.space || token.hardBreak || token.width <= maxWidth || maxWidth <= 0) return [token];
  const pieces: PdfToken[] = [];
  let current = "";
  for (const char of token.text) {
    const next = current + char;
    const width = measureToken(next, token.bold, token.italic, token.size, measure);
    if (current && width > maxWidth) {
      pieces.push({
        ...token,
        text: current,
        width: measureToken(current, token.bold, token.italic, token.size, measure),
        space: false,
      });
      current = char;
    } else {
      current = next;
    }
  }
  if (current) {
    pieces.push({
      ...token,
      text: current,
      width: measureToken(current, token.bold, token.italic, token.size, measure),
      space: false,
    });
  }
  return pieces.length > 0 ? pieces : [token];
}

function fontStyle(bold: boolean, italic: boolean) {
  if (bold && italic) return "bolditalic";
  if (bold) return "bold";
  if (italic) return "italic";
  return "normal";
}

function pdfSafe(value: string) {
  return value
    .replace(/\u2014/g, "—")
    .replace(/\u2013/g, "–")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\u2026/g, "...")
    .replace(/\u00a0/g, " ");
}
