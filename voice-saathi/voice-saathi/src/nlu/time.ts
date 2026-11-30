// Reads reminder times such as "kal subah 8 baje", "saade paanch baje",
// "10 minute baad", "tomorrow at 6:30 pm" or "शाम सात बजे".
import { normalizeWord } from "./normalize";
import type { Token } from "./tokens";

export interface ParsedTime {
  /** When to remind, as epoch milliseconds. */
  at: number;
  /** Positions of the words that described the time. */
  used: Set<number>;
}

const NUMBER_WORDS = [
  "ek one एक", "do two दो", "teen three तीन", "chaar char four चार", "paanch panch five पांच पाँच",
  "chhe che chah chhah six छह छः छे", "saat seven सात", "aath aat eight आठ", "nau nine नौ",
  "das ten दस", "gyarah gyara eleven ग्यारह", "barah baarah bara twelve बारह",
];
const NUMBERS = new Map<string, number>(
  NUMBER_WORDS.flatMap((list, i) => list.split(" ").map((w) => [normalizeWord(w), i + 1] as [string, number])),
);
const HALVES = new Map<string, number>([["dedh", 1.5], [normalizeWord("डेढ़"), 1.5], ["dhai", 2.5], [normalizeWord("ढाई"), 2.5]]);
const FIXED: Record<string, number> = { pandrah: 15, bees: 20, twenty: 20, tees: 30, thirty: 30, fifteen: 15 };
const DAY_PARTS = ["subah", "dopahar", "shaam", "raat", "am", "pm"];
const HOUR_MARKERS = ["baje", "am", "pm"];

export function toNumber(word: string | undefined): number | null {
  if (!word) return null;
  if (/^\d{1,3}$/.test(word)) return Number(word);
  return NUMBERS.get(word) ?? HALVES.get(word) ?? FIXED[word] ?? null;
}

/** Converts a 12-hour value plus a part of day into a 24-hour value. */
function to24(hour: number, part: string): number {
  if (hour > 12) return hour;
  if (part === "am" || part === "subah") return hour % 12;
  if (part === "pm" || part === "shaam") return (hour % 12) + 12;
  if (part === "dopahar") return hour === 12 || hour >= 7 ? hour : hour + 12;
  if (hour === 12) return 0; // raat 12 baje
  return hour <= 4 ? hour : hour + 12;
}

/** "10 minute baad", "in 2 hours", "aadha ghanta baad". */
function relativeTime(words: string[], now: number): ParsedTime | null {
  for (let i = 1; i < words.length; i++) {
    const unit = words[i] === "minute" ? 60_000 : words[i] === "ghanta" ? 3_600_000 : 0;
    if (!unit) continue;
    const half = ["aadha", "adha", "half", normalizeWord("आधा"), normalizeWord("आधे")].includes(words[i - 1]);
    const count = half ? 0.5 : toNumber(words[i - 1]) ?? (["a", "an"].includes(words[i - 1]) ? 1 : null);
    if (count === null || count <= 0) continue;
    const used = new Set([i - 1, i]);
    words.forEach((w, j) => (w === "baad" || w === "in") && used.add(j));
    return { at: now + count * unit, used };
  }
  return null;
}

export function parseTime(tokens: Token[], now: number): ParsedTime | null {
  const words = tokens.map((t) => t.word);
  const relative = relativeTime(words, now);
  if (relative) return relative;

  const used = new Set<number>();
  let hour: number | null = null;
  let minute = 0;
  let part: string | undefined;
  let dayOffset: number | undefined;

  words.forEach((word, i) => {
    const day = { aaj: 0, kal: 1, parso: 2 }[word];
    if (day !== undefined) { dayOffset = day; used.add(i); }
    if (DAY_PARTS.includes(word)) { part = word; used.add(i); }
  });

  for (let i = 0; i < words.length && hour === null; i++) {
    const clock = words[i].match(/^(\d{1,2}):(\d{2})(am|pm)?$/);
    const compact = words[i].match(/^(\d{1,2})(am|pm)$/);
    if (clock) {
      hour = Number(clock[1]); minute = Number(clock[2]); part = clock[3] ?? part; used.add(i);
    } else if (compact) {
      hour = Number(compact[1]); part = compact[2]; used.add(i);
    } else {
      // A number just before "baje"/"am"/"pm", or just after "at" or a part of day.
      const before = HOUR_MARKERS.includes(words[i]) ? i - 1 : -1;
      const after = words[i] === "at" || DAY_PARTS.includes(words[i]) ? i + 1 : -1;
      const index = toNumber(words[before]) !== null ? before : toNumber(words[after]) !== null ? after : -1;
      if (index < 0) continue;
      hour = toNumber(words[index]);
      used.add(i).add(index);
      const modifier = words[index - 1];
      const shift = modifier === "saade" ? 0.5 : modifier === "sava" ? 0.25 : modifier === "paune" ? -0.25 : 0;
      if (shift && hour !== null) { hour += shift; used.add(index - 1); }
    }
  }
  if (hour === null || hour < 0 || hour >= 24 || minute > 59) return null;

  const totalMinutes = Math.round(hour * 60) + minute;
  const wholeHour = Math.floor(totalMinutes / 60);
  minute = totalMinutes % 60;

  const build = (offset: number, h: number) => {
    const date = new Date(now);
    date.setDate(date.getDate() + offset);
    date.setHours(h, minute, 0, 0);
    return date.getTime();
  };
  // Without "subah/shaam", office hours are assumed for 1 to 5 o'clock.
  const guess = (h: number) => (h >= 1 && h <= 5 ? h + 12 : h);

  let at: number;
  if (part) {
    const h = to24(wholeHour, part);
    at = build(dayOffset ?? 0, h);
    if (at <= now) at = build((dayOffset ?? 0) + 1, h);
  } else if (!dayOffset && wholeHour <= 12) {
    const next = [wholeHour % 12, (wholeHour % 12) + 12].map((h) => build(0, h)).find((t) => t > now);
    at = next ?? build(1, guess(wholeHour));
  } else {
    at = build(dayOffset ?? 0, guess(wholeHour));
    if (at <= now) at = build((dayOffset ?? 0) + 1, guess(wholeHour));
  }
  return { at, used };
}
