export type KindleSlice = {
  paragraphIndex: number;
  text: string;
  startOffset: number;
};

const PAGE_SLACK = 4;

export function layoutKindlePages({
  paragraphs,
  pageHeight,
  openingHeight,
  measure,
}: {
  paragraphs: string[];
  pageHeight: number;
  openingHeight: number;
  measure: (text: string, paragraphIndex: number, startOffset: number) => number;
}): KindleSlice[][] {
  if (pageHeight <= 0) return [[]];

  const pages: KindleSlice[][] = [];
  let slices: KindleSlice[] = [];
  let used = Math.min(Math.max(0, openingHeight), pageHeight);

  const remaining = () => pageHeight - used;

  function breakPage() {
    pages.push(slices);
    slices = [];
    used = 0;
  }

  for (let index = 0; index < paragraphs.length; index += 1) {
    let offset = 0;
    let rest = paragraphs[index] ?? "";

    if (rest.length === 0) {
      const height = measure("\u00a0", index, 0);
      if (slices.length > 0 && height > remaining()) breakPage();
      slices.push({ paragraphIndex: index, text: "", startOffset: 0 });
      used += height;
      continue;
    }

    while (rest.length > 0) {
      if (slices.length === 0 && used > 0 && remaining() <= PAGE_SLACK) {
        breakPage();
      }

      const height = measure(rest, index, offset);
      const budget = remaining() - PAGE_SLACK;

      if (height <= budget || (slices.length === 0 && height <= remaining())) {
        slices.push({ paragraphIndex: index, text: rest, startOffset: offset });
        used += height;
        break;
      }

      const room = Math.max(1, slices.length === 0 ? remaining() : budget);
      const count = charsThatFit(rest, room, (sample) => measure(sample, index, offset));
      if (count <= 0) {
        if (slices.length > 0 || used > 0) {
          breakPage();
          continue;
        }
      }
      const cut = count > 0 ? snapToWord(rest, count) : forceAdvance(rest);
      const piece = rest.slice(0, Math.max(1, cut));
      slices.push({
        paragraphIndex: index,
        text: piece,
        startOffset: offset,
      });
      used += measure(piece, index, offset);
      const consumed = consumeWhitespace(rest, piece.length);
      offset += consumed;
      rest = rest.slice(consumed);
      if (rest.length > 0) breakPage();
    }
  }

  if (slices.length > 0 || pages.length === 0) pages.push(slices);
  return pages;
}

export function pageForAnchor(
  pages: KindleSlice[][],
  paragraphIndex: number,
  offset: number,
) {
  const exact = pages.findIndex((slices) =>
    slices.some(
      (slice) =>
        slice.paragraphIndex === paragraphIndex &&
        offset >= slice.startOffset &&
        offset < slice.startOffset + Math.max(slice.text.length, 1),
    ),
  );
  if (exact >= 0) return exact;

  const following = pages.findIndex((slices) =>
    slices.some(
      (slice) =>
        slice.paragraphIndex > paragraphIndex ||
        (slice.paragraphIndex === paragraphIndex && slice.startOffset > offset),
    ),
  );
  if (following > 0) return following - 1;
  return Math.max(0, pages.length - 1);
}

function charsThatFit(
  text: string,
  maxHeight: number,
  measure: (sample: string) => number,
) {
  if (maxHeight <= 0) return 0;
  if (measure(text) <= maxHeight) return text.length;

  let low = 0;
  let high = text.length;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (measure(text.slice(0, mid)) <= maxHeight) low = mid;
    else high = mid - 1;
  }
  return low;
}

function snapToWord(text: string, count: number) {
  if (count >= text.length) return text.length;
  if (count <= 1) return Math.max(1, count);
  const space = text.lastIndexOf(" ", count);
  if (space > 0) return space;
  return count;
}

function forceAdvance(text: string) {
  const space = text.search(/\s/);
  if (space > 0) return space;
  return Math.min(text.length, 1);
}

function consumeWhitespace(text: string, cut: number) {
  let end = cut;
  while (end < text.length && /\s/.test(text[end] ?? "")) end += 1;
  return Math.max(1, end);
}
