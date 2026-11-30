// Rule-based intent recognition. No network and no API key needed.
import { CONTACTS, type Contact } from "../data/contacts";
import { matchContacts, type ContactMatch } from "./contacts";
import { parseTime } from "./time";
import { tokenize, type Token } from "./tokens";

export type Intent =
  | "call" | "video_call" | "send_message" | "check_bill" | "pay_bill" | "other_bill"
  | "reminder" | "show_reminders" | "open_contacts" | "help" | "home" | "unknown";

export interface Command extends ContactMatch {
  intent: Intent;
  /** True for "Rahul ko call mat karo": the action must not happen. */
  negated: boolean;
  /** Message text, in the user's own words. */
  message: string | null;
  reminderTitle: string;
  reminderAt: number | null;
}

const SEPARATORS = ["ki", "that", "saying"];
const SPEAKING = ["message", "sms", "whatsapp", "bhejo", "bolo", "likho", "reminder", "dilao"];
const ACTIONS = ["call", "videocall", "phone", "video", "karo", "lagao", "bhejo", "bharo", "pay", "bolo", "dilao", "message"];
const NEGATORS = ["mat", "nahi", "dont", "never", "not"];
const TITLE_NOISE = new Set(
  ("reminder yaad dilao lagao karo do de dijiye mujhe mera ka ke ki kii ko liye ek set a an the for me to at on in " +
    "please baad hai aur plz create add dena").split(" "),
);

/** Finds where the command ends and the message itself begins ("... bhejo ki <message>"). */
function findBody(text: string, tokens: Token[]): { commandEnd: number; bodyStart: number } | null {
  let sawSpeaking = false;
  for (let i = 0; i < tokens.length; i++) {
    const word = tokens[i].word;
    if (sawSpeaking) {
      if (text.slice(tokens[i - 1].end, tokens[i].start).includes(":")) {
        return { commandEnd: i, bodyStart: tokens[i].start };
      }
      // "की" (of) is often returned instead of "कि" (that) straight after a verb.
      const looseKi = word === "kii" && ["bhejo", "bolo", "likho", "do", "karo", "message"].includes(tokens[i - 1].word);
      if (SEPARATORS.includes(word) || looseKi) return { commandEnd: i, bodyStart: tokens[i].end };
    }
    if (SPEAKING.includes(word)) sawSpeaking = true;
  }
  return null;
}

export function tidyMessage(body: string): string | null {
  const clean = body.replace(/^[\s,.:;"'-]+/, "").replace(/[\s,;:"'-]+$/, "").trim();
  return clean ? clean[0].toUpperCase() + clean.slice(1) : null;
}

function isNegated(words: string[]): boolean {
  return words.some((word, i) => {
    const softNo = word === "na" && ["karo", "lagao", "bhejo", "bharo"].includes(words[i + 1]);
    if (!NEGATORS.includes(word) && !softNo) return false;
    const around = [words[i - 1], words[i + 1], words[i + 2], words[i + 3]];
    return softNo || around.some((w) => ACTIONS.includes(w));
  });
}

function classify(words: Set<string>, tokenCount: number, hasContact: boolean): Intent {
  const has = (...list: string[]) => list.some((w) => words.has(w));

  if (has("reminder") || (has("yaad") && has("dilao"))) {
    return has("dikhao", "kholo", "list") ? "show_reminders" : "reminder";
  }
  const calling = has("call", "videocall") || (has("baat") && has("karo", "mujhe", "se")) || (has("talk", "speak") && hasContact);
  if (has("message", "sms")) return has("call", "videocall") ? "unknown" : "send_message";
  if (has("whatsapp") && !calling && !has("video")) return "send_message";
  if (hasContact && !calling && !has("phone", "video") && has("bolo", "likho", "bhejo")) return "send_message";

  const power = has("bijli", "electricity", "light");
  if (has("bill") || (power && has("pay", "bharo", "check"))) {
    if (has("call", "videocall")) return "unknown"; // two different requests at once
    if (!power && has("paani", "gas", "mobile", "phone", "whatsapp")) return "other_bill";
    return has("pay", "bharo") ? "pay_bill" : "check_bill";
  }
  if (has("videocall") || (has("video") && (calling || has("phone") || hasContact))) return "video_call";
  if (calling || has("phone")) {
    return hasContact || calling || has("lagao", "karo") || tokenCount <= 2 ? "call" : "unknown";
  }
  if (has("contacts")) return "open_contacts";
  if (has("madad")) return "help";
  if (tokenCount <= 3 && has("home", "wapas")) return "home";
  return "unknown";
}

export function parseCommand(text: string, now: number, contacts: Contact[] = CONTACTS): Command {
  const tokens = tokenize(text);
  const body = findBody(text, tokens);
  const command = body ? tokens.slice(0, body.commandEnd) : tokens;
  const match = matchContacts(command, contacts);
  const words = new Set(command.map((t) => t.word));
  const intent = classify(words, command.length, match.exact.length + match.similar.length > 0);

  let message: string | null = null;
  if (intent === "send_message" && body) message = tidyMessage(text.slice(body.bodyStart));

  let reminderAt: number | null = null;
  let reminderTitle = "";
  if (intent === "reminder") {
    const time = parseTime(tokens, now);
    reminderAt = time?.at ?? null;
    const leftover = tokens.filter((t, i) => !time?.used.has(i) && !TITLE_NOISE.has(t.word)
      && !["kal", "aaj", "parso", "subah", "dopahar", "shaam", "raat", "baje"].includes(t.word));
    reminderTitle = tidyMessage(body ? text.slice(body.bodyStart) : leftover.map((t) => t.raw).join(" ")) ?? "";
  }

  return { intent, negated: isNegated(command.map((t) => t.word)), ...match, message, reminderTitle, reminderAt };
}
