export interface Token {
  /** Exactly what was said or typed. */
  raw: string;
  /** Normalised spelling. */
  word: string;
  start: number;
  end: number;
}

const WORDS = /[\p{L}\p{M}\p{N}‌‍]+(?:['’.:][\p{L}\p{M}\p{N}‌‍]+)*/gu;
const DEVANAGARI_DIGITS = "०१२३४५६७८९";

/** Lower-cases and removes spelling noise such as nukta dots and apostrophes. */
export function normalizeWord(input: string): string {
  return input
    .toLowerCase()
    .replace(/['’]s$/, "")
    .normalize("NFD")
    .replace(/[़‌‍'’.]/g, "")
    .replace(/ँ/g, "ं") // chandrabindu and anusvara are used interchangeably
    .normalize("NFC")
    .replace(/[०-९]/g, (d) => String(DEVANAGARI_DIGITS.indexOf(d)));
}

export function splitWords(text: string): Token[] {
  return Array.from(text.matchAll(WORDS), (m) => ({
    raw: m[0],
    word: normalizeWord(m[0]),
    start: m.index,
    end: m.index + m[0].length,
  }));
}
