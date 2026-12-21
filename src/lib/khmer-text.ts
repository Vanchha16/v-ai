/**
 * Khmer line breaking.
 *
 * Khmer has few spaces, so a browser canvas does not know where a line may end.
 * We find word boundaries with Intl.Segmenter and only break there.
 */

const KHMER = /[\u1780-\u17FF\u19E0-\u19FF]/;
/** These must stay with the word before them: ៗ ។ ៕ ៖ ៛ and closing marks. */
const STAYS_WITH_PREVIOUS = /^[\u17D4-\u17DB%!?,.;:)\]}»”’]/;
/** These must stay with the word after them. */
const STAYS_WITH_NEXT = /[$(\[{«“‘@#]$/;
const ENDS_WITH_SPACE = /[ \t\u200B]$/;
const COENG = "\u17D2";

const words = new Intl.Segmenter("km", { granularity: "word" });
const graphemes = new Intl.Segmenter("km", { granularity: "grapheme" });

function mayBreak(before: string, after: string): boolean {
  if (ENDS_WITH_SPACE.test(before)) return true;
  if (/^\s/.test(after)) return false; // keep the space at the end of the line
  if (STAYS_WITH_PREVIOUS.test(after) || STAYS_WITH_NEXT.test(before)) return false;
  if (before.endsWith("\u00A0")) return false;
  return KHMER.test(before.at(-1) ?? "") || KHMER.test(after[0] ?? "");
}

/** Split text into pieces that must never be broken. */
export function unbreakablePieces(text: string): string[] {
  const pieces: string[] = [];
  for (const { segment } of words.segment(text)) {
    const last = pieces.at(-1);
    if (last !== undefined && !mayBreak(last, segment)) {
      pieces[pieces.length - 1] = last + segment;
    } else {
      pieces.push(segment);
    }
  }
  return pieces;
}

/** Letters with their vowels and subscripts kept together, for very long words. */
export function clusters(text: string): string[] {
  const out: string[] = [];
  for (const { segment } of graphemes.segment(text)) {
    const last = out.at(-1);
    if (last?.endsWith(COENG)) out[out.length - 1] = last + segment;
    else out.push(segment);
  }
  return out;
}

export type Measure = (text: string) => number;

const tidy = (line: string) => line.replace(/[ \t\u200B]+$/, "");

export function wrapText(text: string, maxWidth: number, measure: Measure): string[] {
  const lines: string[] = [];
  for (const paragraph of text.normalize("NFC").split(/\r?\n/)) {
    let line = "";
    for (const piece of unbreakablePieces(paragraph.trim())) {
      if (measure(tidy(line + piece)) <= maxWidth) {
        line += piece;
        continue;
      }
      if (tidy(line)) lines.push(tidy(line));
      line = "";
      if (measure(tidy(piece)) <= maxWidth) {
        line = piece;
        continue;
      }
      for (const cluster of clusters(piece)) {
        if (line && measure(line + cluster) > maxWidth) {
          lines.push(line);
          line = "";
        }
        line += cluster;
      }
    }
    if (tidy(line)) lines.push(tidy(line));
  }
  return lines;
}

export interface FittedText {
  lines: string[];
  size: number;
  /** False when the text is too long even at the smallest size. */
  fits: boolean;
}

/** Make text smaller, step by step, until it fits the width and line limit. */
export function fitText(opts: {
  text: string;
  width: number;
  maxLines: number;
  maxSize: number;
  minSize: number;
  measureAt: (size: number) => Measure;
}): FittedText {
  let size = opts.maxSize;
  for (;;) {
    const lines = wrapText(opts.text, opts.width, opts.measureAt(size));
    if (lines.length <= opts.maxLines) return { lines, size, fits: true };
    if (size <= opts.minSize) return { lines, size, fits: false };
    size = Math.max(opts.minSize, Math.floor(size * 0.95));
  }
}
