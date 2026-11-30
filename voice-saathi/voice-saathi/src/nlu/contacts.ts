import type { Contact } from "../data/contacts";
import { LEXICON } from "./lexicon";
import { normalizeWord, type Token } from "./normalize";

export interface ContactMatch {
  /** Names heard clearly. */
  exact: Contact[];
  /** Near misses. The user must pick one of these; they are never chosen automatically. */
  similar: Contact[];
}

/** Number of single-letter edits needed to turn one word into another. */
export function editDistance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    row = next;
  }
  return row[b.length];
}

export function matchContacts(tokens: Token[], contacts: Contact[]): ContactMatch {
  const exact: Contact[] = [];
  const similar: Contact[] = [];
  for (const token of tokens) {
    const spoken = normalizeWord(token.raw);
    const hit = contacts.find((c) => c.aliases.some((a) => normalizeWord(a) === spoken));
    if (hit) {
      if (!exact.includes(hit)) exact.push(hit);
      continue;
    }
    if (spoken.length < 4 || LEXICON.has(spoken)) continue;
    const near = contacts.filter((c) =>
      c.aliases.some((a) => a.length >= 4 && a[0] === spoken[0] && editDistance(a, spoken) === 1),
    );
    for (const contact of near) if (!similar.includes(contact)) similar.push(contact);
  }
  return { exact, similar: similar.filter((c) => !exact.includes(c)) };
}
