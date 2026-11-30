import type { ReplyKey } from "../dialog/types";

export type LanguageId = "hinglish" | "hi" | "en";

/** Ready-to-speak words for the facts inside a reply. */
export interface ReplyWords {
  names: string;
  body: string;
  title: string;
  when: string;
  duration: string;
  consumer: string;
  amount: string;
  due: string;
  dueNote: string;
}

export type UiKey =
  | "tagline" | "greetingTitle" | "tapToSpeak" | "listening" | "processing" | "stopListening"
  | "typeLabel" | "typePlaceholder" | "send" | "youSaid" | "correctIt" | "hearAgain"
  | "soundOn" | "soundOff" | "textSize" | "language"
  | "cardCall" | "cardVideo" | "cardBill" | "cardMessage" | "examplesTitle"
  | "history" | "noHistory" | "clear" | "you" | "saathi"
  | "contacts" | "reminders" | "home" | "chooseName" | "didYouMean"
  | "callBtn" | "videoBtn" | "payBtn" | "sendBtn" | "saveBtn" | "cancel" | "endCall" | "change" | "done"
  | "callQuestion" | "videoQuestion" | "ringing" | "connected" | "demoCall" | "mute" | "speaker"
  | "cameraOn" | "cameraOff" | "cameraBlocked"
  | "billTitle" | "consumer" | "consumerNo" | "amount" | "dueDate" | "dueToday" | "overdue"
  | "paymentDone" | "transactionId" | "paidOn" | "noRealMoney" | "resetDemo"
  | "messageTo" | "messageWaiting" | "delivered" | "demoMessage"
  | "reminderTitle" | "reminderDefault" | "noReminders" | "remove" | "dismiss" | "reminderNote"
  | "noMic" | "micDenied" | "micNetwork" | "micMissing" | "micError"
  | "aiOn" | "aiOff" | "demoNotice";

export interface LanguagePack {
  id: LanguageId;
  /** Name shown in the language selector. */
  label: string;
  /** Language the speech engine listens for. */
  recognitionLang: string;
  /** Preferred voice for spoken replies. */
  speechLang: string;
  /** Locale for dates. */
  dateLocale: string;
  ui: Record<UiKey, string>;
  replies: Record<ReplyKey, (w: ReplyWords) => string>;
  amount: (rupees: number) => string;
  dueNote: (days: number) => string;
  duration: (minutes: number, seconds: number) => string;
  /** Sentences the user can tap or say. */
  examples: string[];
}
