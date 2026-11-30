import { JOINED, LEXICON } from "./lexicon";
import { normalizeWord, splitWords, type Token } from "./normalize";

export type { Token };

const joined = new Map(Object.entries(JOINED).map(([k, v]) => [k.split(" ").map(normalizeWord).join(" "), v]));

/** Splits text into words and replaces each word with its canonical form. */
export function tokenize(text: string): Token[] {
  const words = splitWords(text);
  const out: Token[] = [];
  for (let i = 0; i < words.length; i++) {
    const current = words[i];
    const next = words[i + 1];
    const pair = next && joined.get(`${current.word} ${next.word}`);
    if (pair) {
      out.push({ raw: text.slice(current.start, next.end), word: pair, start: current.start, end: next.end });
      i++;
    } else {
      out.push({ ...current, word: LEXICON.get(current.word) ?? current.word });
    }
  }
  return out;
}
