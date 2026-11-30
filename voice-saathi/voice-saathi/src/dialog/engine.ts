// The conversation "brain": a pure function from (state, event) to the next state.
// Safety rule: calls, payments, messages and reminders happen only inside `confirm`,
// and `confirm` does something only when the user is on a confirmation screen.
import { BILL } from "../data/bill";
import { CONTACTS } from "../data/contacts";
import { isPureCancel, readAnswer, readOrdinal, wantsToChange, wantsToEndCall, type ConfirmKind } from "../nlu/answers";
import { matchContacts } from "../nlu/contacts";
import { parseCommand, tidyMessage, type Command, type Intent } from "../nlu/intent";
import { parseTime, toNumber } from "../nlu/time";
import { tokenize } from "../nlu/tokens";
import type { DialogEvent, DialogState, Pending, Reminder, Reply, ReplyData, ReplyKey, View } from "./types";

/** Voice results below this confidence are never acted on. Zero means "not reported". */
export const MIN_CONFIDENCE = 0.5;
const HISTORY_LIMIT = 60;
const HOME: View = { name: "home" };
const ACTIONABLE: Intent[] = ["call", "video_call", "send_message", "check_bill", "pay_bill", "reminder"];

export function initialState(reminders: Reminder[] = []): DialogState {
  return {
    view: HOME, reply: { key: "greeting" }, replyId: 0, history: [], nextTurnId: 1,
    unclear: null, receipt: null, reminders, alert: null,
  };
}

export const isUncertain = (confidence: number | null) =>
  confidence !== null && confidence > 0 && confidence < MIN_CONFIDENCE;

/**
 * Speech engines return several guesses. The top guess is used, unless it means nothing and a
 * later confident guess does (helpful with accents). Answers to questions use the top guess only.
 */
export function chooseGuess<T extends { transcript: string; confidence: number }>(guesses: T[], view: View, now: number): T {
  const first = guesses[0];
  if (confirmKind(view) || view.name === "askMessage" || view.name === "inCall") return first;
  const understood = (g: T) => !isUncertain(g.confidence) && parseCommand(g.transcript, now).intent !== "unknown";
  return understood(first) ? first : (guesses.find(understood) ?? first);
}

export function confirmKind(view: View): ConfirmKind | null {
  if (view.name === "confirmCall") return view.kind === "video" ? "videoCall" : "voiceCall";
  if (view.name === "bill" && view.stage === "confirm") return "payment";
  if (view.name === "confirmMessage") return "message";
  if (view.name === "confirmReminder") return "reminder";
  return null;
}

function addTurn(state: DialogState, turn: { who: "user" | "saathi"; text?: string; reply?: Reply }, at: number): DialogState {
  const history = [...state.history, { ...turn, id: state.nextTurnId, at }].slice(-HISTORY_LIMIT);
  return { ...state, history, nextTurnId: state.nextTurnId + 1 };
}

/** Moves to a view and answers the user. */
function say(state: DialogState, now: number, view: View, key: ReplyKey, data: ReplyData = {}): DialogState {
  const reply: Reply = { key, now, ...data };
  return addTurn({ ...state, view, reply, replyId: state.replyId + 1, unclear: null }, { who: "saathi", reply }, now);
}

function doubt(state: DialogState, now: number, heard: string, reason: "confidence" | "unknown", key: ReplyKey): DialogState {
  return { ...say(state, now, state.view, key), unclear: heard ? { heard, reason } : null };
}

function afterPick(state: DialogState, now: number, pending: Pending, contactId: string): DialogState {
  const data = { contactIds: [contactId] };
  if (pending.type === "call") {
    const key = pending.kind === "video" ? "confirmVideo" : "confirmCall";
    return say(state, now, { name: "confirmCall", kind: pending.kind, contactId }, key, data);
  }
  if (!pending.body) return say(state, now, { name: "askMessage", contactId }, "askMessage", data);
  return say(state, now, { name: "confirmMessage", contactId, body: pending.body }, "confirmMessage", { ...data, body: pending.body });
}

function showPicker(state: DialogState, now: number, pending: Pending, ids: string[], similar: boolean, key: ReplyKey) {
  return say(state, now, { name: "pick", pending, ids, similar }, key, { contactIds: ids });
}

const askWhomKey = (pending: Pending): ReplyKey =>
  pending.type === "message" ? "whomToMessage" : pending.kind === "video" ? "whomToVideo" : "whomToCall";

/** Chooses the person: one clear name goes to confirmation, anything else asks. */
function resolvePerson(state: DialogState, now: number, pending: Pending, command: Pick<Command, "exact" | "similar">) {
  if (command.exact.length === 1) return afterPick(state, now, pending, command.exact[0].id);
  if (command.exact.length > 1) return showPicker(state, now, pending, command.exact.map((c) => c.id), false, "whichOne");
  if (command.similar.length) return showPicker(state, now, pending, command.similar.map((c) => c.id), true, "didYouMean");
  return showPicker(state, now, pending, CONTACTS.map((c) => c.id), false, askWhomKey(pending));
}

function openBill(state: DialogState, now: number, key: "billCheck" | "billPay") {
  if (state.receipt) return say(state, now, { name: "bill", stage: "paid" }, "alreadyPaid");
  return say(state, now, { name: "bill", stage: "confirm" }, key);
}

function runCommand(state: DialogState, now: number, command: Command, text: string): DialogState {
  if (command.negated && ACTIONABLE.includes(command.intent)) return say(state, now, HOME, "notDoing");
  switch (command.intent) {
    case "call":
    case "video_call":
      return resolvePerson(state, now, { type: "call", kind: command.intent === "call" ? "voice" : "video" }, command);
    case "send_message":
      return resolvePerson(state, now, { type: "message", body: command.message }, command);
    case "check_bill":
      return openBill(state, now, "billCheck");
    case "pay_bill":
      return openBill(state, now, "billPay");
    case "other_bill":
      return say(state, now, HOME, "onlyElectricity");
    case "reminder": {
      const title = command.reminderTitle;
      if (command.reminderAt === null) return say(state, now, { name: "askTime", request: text, title }, "askTime");
      const view: View = { name: "confirmReminder", title, at: command.reminderAt };
      return say(state, now, view, "confirmReminder", { title, at: command.reminderAt });
    }
    case "show_reminders":
      return say(state, now, { name: "reminders" }, state.reminders.length ? "reminders" : "noReminders");
    case "open_contacts":
      return say(state, now, { name: "contacts" }, "contacts");
    case "help":
      return say(state, now, HOME, "help");
    case "home":
      return say(state, now, HOME, "greeting");
    default:
      return state;
  }
}

function confirm(state: DialogState, now: number, seed: number): DialogState {
  const view = state.view;
  if (view.name === "confirmCall") {
    const next: View = { name: "inCall", kind: view.kind, contactId: view.contactId, startedAt: now };
    return say(state, now, next, view.kind === "video" ? "videoCalling" : "calling", { contactIds: [view.contactId] });
  }
  if (view.name === "bill" && view.stage === "confirm" && !state.receipt) {
    const day = new Date(now).toISOString().slice(0, 10).replace(/-/g, "");
    const serial = Math.floor(seed * 1_000_000).toString().padStart(6, "0");
    const receipt = { transactionId: `DEMO-${day}-${serial}`, amount: BILL.amount, paidAt: now };
    return say({ ...state, receipt }, now, { name: "bill", stage: "paid" }, "paid");
  }
  if (view.name === "confirmMessage") {
    const next: View = { name: "messageSent", contactId: view.contactId, body: view.body, sentAt: now };
    return say(state, now, next, "messageSent", { contactIds: [view.contactId] });
  }
  if (view.name === "confirmReminder") {
    const reminder: Reminder = { id: `r${now}-${Math.floor(seed * 1e6)}`, title: view.title, at: view.at, fired: false };
    const reminders = [...state.reminders, reminder].sort((a, b) => a.at - b.at);
    return say({ ...state, reminders }, now, { name: "reminders" }, "reminderSaved", { title: view.title, at: view.at });
  }
  return state;
}

function endCall(state: DialogState, now: number): DialogState {
  const view = state.view;
  if (view.name !== "inCall") return state;
  const seconds = Math.max(0, Math.round((now - view.startedAt) / 1000));
  return say(state, now, HOME, "callEnded", { contactIds: [view.contactId], seconds });
}

function utterance(state: DialogState, event: Extract<DialogEvent, { type: "utterance" }>): DialogState {
  const { now, seed, source } = event;
  const text = event.text.trim();
  if (!text) return doubt(state, now, "", "confidence", "unclear");
  const heard = addTurn(state, { who: "user", text }, now);
  if (isUncertain(event.confidence)) return doubt(heard, now, text, "confidence", "unclear");

  const view = heard.view;
  const command = parseCommand(text, now);
  const isNewRequest = command.intent !== "unknown";
  const unsure: ReplyKey = source === "voice" ? "unclear" : "notUnderstood";

  const kind = confirmKind(view);
  if (kind) {
    const answer = readAnswer(text, kind);
    if (answer === "yes") return confirm(heard, now, seed);
    if (view.name === "confirmMessage" && wantsToChange(text)) {
      return say(heard, now, { name: "askMessage", contactId: view.contactId }, "askMessage", { contactIds: [view.contactId] });
    }
    if (answer === "no") return say(heard, now, HOME, "cancelled");
    // A different request replaces the pending one; the pending one is not executed.
    if (isNewRequest) return runCommand(heard, now, command, text);
    return doubt(heard, now, text, "unknown", "sayYesNo");
  }

  if (view.name === "inCall") {
    return wantsToEndCall(text) ? endCall(heard, now) : say(heard, now, view, "inCall");
  }
  if (view.name === "askMessage") {
    if (isPureCancel(text)) return say(heard, now, HOME, "cancelled");
    const body = tidyMessage(text.replace(/^(ki|कि|that)\s+/i, ""));
    if (!body) return doubt(heard, now, text, "unknown", unsure);
    return afterPick(heard, now, { type: "message", body }, view.contactId);
  }
  if (isPureCancel(text)) return say(heard, now, HOME, "cancelled");

  if (view.name === "askTime") {
    // Keep words from the first request (such as "kal") and add the answer.
    const answer = tokenize(text).every((t) => toNumber(t.word) !== null) ? `${text} baje` : text;
    const time = parseTime(tokenize(`${view.request} . ${answer}`), now);
    if (time) {
      return say(heard, now, { name: "confirmReminder", title: view.title, at: time.at }, "confirmReminder", { title: view.title, at: time.at });
    }
    if (!isNewRequest) return doubt(heard, now, text, "unknown", "askTimeAgain");
  }

  if (view.name === "pick" && !isNewRequest) {
    const named = matchContacts(tokenize(text), CONTACTS);
    if (named.exact.length === 1) return afterPick(heard, now, view.pending, named.exact[0].id);
    if (named.exact.length > 1 || named.similar.length) return resolvePerson(heard, now, view.pending, named);
    const position = readOrdinal(text);
    if (position !== null && view.ids[position]) return afterPick(heard, now, view.pending, view.ids[position]);
    return doubt(heard, now, text, "unknown", "pickAgain");
  }

  if (!isNewRequest) return doubt(heard, now, text, "unknown", unsure);
  return runCommand(heard, now, command, text);
}

export function step(state: DialogState, event: DialogEvent): DialogState {
  switch (event.type) {
    case "utterance":
      return utterance(state, event);
    case "confirm":
      return confirm(state, event.now, event.seed);
    case "cancel":
      return say(state, event.now, HOME, "cancelled");
    case "choose":
      return state.view.name === "pick" ? afterPick(state, event.now, state.view.pending, event.contactId) : state;
    case "start": {
      if (state.view.name === "inCall") return state;
      if (event.action === "bill") return openBill(state, event.now, "billPay");
      const pending: Pending = event.action === "message"
        ? { type: "message", body: null }
        : { type: "call", kind: event.action === "video" ? "video" : "voice" };
      return event.contactId
        ? afterPick(state, event.now, pending, event.contactId)
        : showPicker(state, event.now, pending, CONTACTS.map((c) => c.id), false, askWhomKey(pending));
    }
    case "endCall":
      return endCall(state, event.now);
    case "navigate": {
      if (state.view.name === "inCall") return state;
      if (event.to === "home") return say(state, event.now, HOME, "greeting");
      const key: ReplyKey = event.to === "contacts" ? "contacts" : state.reminders.length ? "reminders" : "noReminders";
      return say(state, event.now, { name: event.to }, key);
    }
    case "noSpeech":
      return doubt(state, event.now, "", "confidence", "unclear");
    case "changeMessage":
      if (state.view.name !== "confirmMessage") return state;
      return say(state, event.now, { name: "askMessage", contactId: state.view.contactId }, "askMessage", { contactIds: [state.view.contactId] });
    case "reminderDue": {
      const due = state.reminders.find((r) => r.id === event.id && !r.fired);
      if (!due) return state;
      const reminders = state.reminders.map((r) => (r.id === due.id ? { ...r, fired: true } : r));
      // An "ok" meant for the reminder must never confirm a waiting payment, call or message.
      const view = confirmKind(state.view) ? HOME : state.view;
      return say({ ...state, reminders, alert: due }, event.now, view, "reminderDue", { title: due.title, at: due.at });
    }
    case "dismissAlert":
      return { ...state, alert: null };
    case "deleteReminder":
      return { ...state, reminders: state.reminders.filter((r) => r.id !== event.id) };
    case "aiResult": {
      // Ignore late answers, and never let the AI act while a question is pending.
      if (state.view.name !== "home" || state.unclear?.heard !== event.heard) return state;
      const base = parseCommand(event.heard, event.now);
      const person = CONTACTS.filter((c) => c.id === event.contactId);
      const command: Command = {
        ...base, intent: event.intent as Intent, exact: person, similar: [], message: event.message,
      };
      return ACTIONABLE.includes(command.intent) || command.intent === "open_contacts"
        ? runCommand(state, event.now, command, event.heard)
        : state;
    }
    case "clearHistory":
      return { ...state, history: [] };
    case "resetDemo":
      return { ...initialState(), replyId: state.replyId + 1, reply: { key: "greeting", now: event.now } };
  }
}
