export type CallKind = "voice" | "video";

/** What we are waiting to do once the user has chosen a person. */
export type Pending = { type: "call"; kind: CallKind } | { type: "message"; body: string | null };

/** The screen the user is on. Nothing is executed from any screen without a confirmation. */
export type View =
  | { name: "home" }
  | { name: "contacts" }
  | { name: "reminders" }
  | { name: "pick"; pending: Pending; ids: string[]; similar: boolean }
  | { name: "confirmCall"; kind: CallKind; contactId: string }
  | { name: "inCall"; kind: CallKind; contactId: string; startedAt: number }
  | { name: "bill"; stage: "confirm" | "paid" }
  | { name: "askMessage"; contactId: string }
  | { name: "confirmMessage"; contactId: string; body: string }
  | { name: "messageSent"; contactId: string; body: string; sentAt: number }
  | { name: "askTime"; request: string; title: string }
  | { name: "confirmReminder"; title: string; at: number };

export type ReplyKey =
  | "greeting" | "unclear" | "notUnderstood" | "whomToCall" | "whomToVideo" | "whomToMessage"
  | "whichOne" | "didYouMean" | "confirmCall" | "confirmVideo" | "calling" | "videoCalling" | "callEnded"
  | "inCall" | "billCheck" | "billPay" | "paid" | "alreadyPaid" | "askMessage" | "confirmMessage"
  | "messageSent" | "askTime" | "askTimeAgain" | "confirmReminder" | "reminderSaved" | "reminderDue"
  | "reminders" | "noReminders" | "contacts" | "cancelled" | "notDoing" | "sayYesNo" | "pickAgain"
  | "onlyElectricity" | "help";

/** Raw facts for a reply. The language pack turns them into words. */
export interface ReplyData {
  contactIds?: string[];
  body?: string;
  title?: string;
  at?: number;
  now?: number;
  seconds?: number;
}

export interface Reply extends ReplyData {
  key: ReplyKey;
}

export interface Turn {
  id: number;
  at: number;
  who: "user" | "saathi";
  text?: string;
  reply?: Reply;
}

export interface Receipt {
  transactionId: string;
  amount: number;
  paidAt: number;
}

export interface Reminder {
  id: string;
  title: string;
  at: number;
  fired: boolean;
}

export interface DialogState {
  view: View;
  reply: Reply;
  /** Increases with every new reply so it can be spoken exactly once. */
  replyId: number;
  history: Turn[];
  nextTurnId: number;
  /** Set when speech could not be understood, so the user can correct the text. */
  unclear: { heard: string; reason: "confidence" | "unknown" } | null;
  receipt: Receipt | null;
  reminders: Reminder[];
  alert: Reminder | null;
}

export type Source = "voice" | "text";

export type DialogEvent =
  | { type: "utterance"; text: string; confidence: number | null; source: Source; now: number; seed: number }
  | { type: "confirm"; now: number; seed: number }
  | { type: "cancel"; now: number }
  | { type: "choose"; contactId: string; now: number }
  | { type: "start"; action: "call" | "video" | "bill" | "message"; contactId?: string; now: number }
  | { type: "endCall"; now: number }
  | { type: "navigate"; to: "home" | "contacts" | "reminders"; now: number }
  | { type: "noSpeech"; now: number }
  | { type: "changeMessage"; now: number }
  | { type: "reminderDue"; id: string; now: number }
  | { type: "dismissAlert" }
  | { type: "deleteReminder"; id: string }
  | { type: "aiResult"; heard: string; intent: string; contactId: string | null; message: string | null; now: number }
  | { type: "clearHistory" }
  | { type: "resetDemo"; now: number };
