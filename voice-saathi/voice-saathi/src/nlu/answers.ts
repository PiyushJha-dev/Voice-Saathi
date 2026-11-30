// Understanding short replies to a question: yes, no, "hang up", "the second one".
import { tokenize } from "./tokens";

export type ConfirmKind = "voiceCall" | "videoCall" | "payment" | "message" | "reminder";

const NO = new Set(["nahi", "mat", "na", "no", "cancel", "ruko", "rehne", "band", "stop", "dont", "not", "galat", "wapas"]);
const YES = ["haan", "ok", "theek", "confirm", "sahi", "bilkul", "sure"];
const FILLER = ["ji", "karo", "do", "de", "dijiye", "please", "hai", "abhi", "it", "now", "go", "ahead", "yeh", "ye", "ise", "isko", "aap", "lo", "the", "this"];

/** Words that count as "yes" for one kind of question only. */
const ACTION_YES: Record<ConfirmKind, string[]> = {
  voiceCall: ["call", "lagao"],
  videoCall: ["call", "videocall", "lagao"],
  payment: ["pay", "bharo"],
  message: ["bhejo"],
  reminder: ["lagao", "set", "save"],
};
const EXTRA_FILLER: Record<ConfirmKind, string[]> = {
  voiceCall: ["phone"],
  videoCall: ["video"],
  payment: ["bill", "mera"],
  message: ["message"],
  reminder: ["reminder"],
};

const wordsOf = (text: string) => tokenize(text).map((t) => t.word);

/**
 * Reads a reply to a confirmation question. Any "no" word wins. "Yes" is accepted only when
 * every word belongs to a yes-answer, so unrelated speech can never confirm an action.
 */
export function readAnswer(text: string, kind: ConfirmKind): "yes" | "no" | null {
  const words = wordsOf(text);
  if (words.some((w) => NO.has(w))) return "no";
  const strong = new Set([...YES, ...ACTION_YES[kind]]);
  const allowed = new Set([...strong, ...FILLER, ...EXTRA_FILLER[kind]]);
  return words.length && words.every((w) => allowed.has(w)) && words.some((w) => strong.has(w)) ? "yes" : null;
}

/** True only when the whole reply is a cancellation, e.g. "cancel kar do". */
export function isPureCancel(text: string): boolean {
  const words = wordsOf(text);
  const cancelling = ["cancel", "nahi", "ruko", "rehne", "band", "stop", "no"];
  const allowed = new Set([...cancelling, ...FILLER, "mat", "message", "reminder", "call", "wapas"]);
  return words.length > 0 && words.every((w) => allowed.has(w)) && words.some((w) => cancelling.includes(w));
}

export const wantsToEndCall = (text: string) =>
  wordsOf(text).some((w) => ["band", "khatam", "kaato", "rakho", "cancel", "stop", "ruko", "hangup"].includes(w));

export const wantsToChange = (text: string) => wordsOf(text).includes("badlo");

/** "pehla", "second wala", "3" -> position in a list (starting at 0). */
export function readOrdinal(text: string): number | null {
  const lists = [
    ["1", "first", "pehla", "pahla", "पहला", "पहले"],
    ["2", "second", "dusra", "doosra", "दूसरा"],
    ["3", "third", "teesra", "tisra", "तीसरा"],
  ];
  const words = wordsOf(text);
  if (words.length > 3) return null;
  const index = lists.findIndex((list) => list.some((w) => words.includes(w)));
  return index < 0 ? null : index;
}
