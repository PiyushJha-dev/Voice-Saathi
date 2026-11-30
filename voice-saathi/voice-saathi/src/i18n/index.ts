import { BILL, daysUntilDue } from "../data/bill";
import { findContact } from "../data/contacts";
import type { Reply } from "../dialog/types";
import { en } from "./en";
import { hi } from "./hi";
import { hinglish } from "./hinglish";
import type { LanguageId, LanguagePack, ReplyWords } from "./types";

/** Register a new language here after writing its pack. */
export const LANGUAGES: Record<LanguageId, LanguagePack> = { hinglish, hi, en };

export function formatDate(value: number | string, pack: LanguagePack): string {
  const date = typeof value === "string" ? new Date(`${value}T12:00:00`) : new Date(value);
  return new Intl.DateTimeFormat(pack.dateLocale, { day: "numeric", month: "long", year: "numeric" }).format(date);
}

export function formatTime(value: number, pack: LanguagePack): string {
  return new Intl.DateTimeFormat(pack.dateLocale, { hour: "numeric", minute: "2-digit", hour12: true }).format(value);
}

export const formatWhen = (value: number, pack: LanguagePack) => `${formatDate(value, pack)}, ${formatTime(value, pack)}`;

/** Turns a reply (facts) into a sentence in the chosen language. */
export function renderReply(reply: Reply, pack: LanguagePack): string {
  const seconds = reply.seconds ?? 0;
  const words: ReplyWords = {
    names: (reply.contactIds ?? []).map((id) => findContact(id).name[pack.id]).join(", "),
    body: (reply.body ?? "").replace(/[.।!?]+$/, ""),
    title: reply.title || pack.ui.reminderDefault,
    when: reply.at ? formatWhen(reply.at, pack) : "",
    duration: pack.duration(Math.floor(seconds / 60), seconds % 60),
    consumer: BILL.consumerName,
    amount: pack.amount(BILL.amount),
    due: formatDate(BILL.dueDate, pack),
    dueNote: pack.dueNote(daysUntilDue(reply.now ?? Date.now())),
  };
  return pack.replies[reply.key](words);
}
