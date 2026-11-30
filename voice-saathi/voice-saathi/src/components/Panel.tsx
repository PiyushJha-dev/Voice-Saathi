import type { DialogEvent, DialogState } from "../dialog/types";
import type { LanguagePack } from "../i18n/types";
import { BillPanel } from "./BillPanel";
import { ConfirmCallPanel, ContactsPanel, PickPanel } from "./ContactPanels";
import { AskMessagePanel, ConfirmMessagePanel, MessageSentPanel } from "./MessagePanels";
import { AskTimePanel, ConfirmReminderPanel, RemindersPanel } from "./ReminderPanels";

export interface PanelProps {
  pack: LanguagePack;
  act: (event: DialogEvent) => void;
}

/** Picks the screen that matches the conversation. */
export function Panel({ pack, state, act }: PanelProps & { state: DialogState }) {
  const view = state.view;
  const common = { pack, act };
  switch (view.name) {
    case "pick": return <PickPanel {...common} view={view} />;
    case "contacts": return <ContactsPanel {...common} />;
    case "confirmCall": return <ConfirmCallPanel {...common} view={view} />;
    case "bill": return <BillPanel {...common} receipt={view.stage === "paid" ? state.receipt : null} />;
    case "askMessage": return <AskMessagePanel {...common} view={view} />;
    case "confirmMessage": return <ConfirmMessagePanel {...common} view={view} />;
    case "messageSent": return <MessageSentPanel {...common} view={view} />;
    case "askTime": return <AskTimePanel {...common} />;
    case "confirmReminder": return <ConfirmReminderPanel {...common} view={view} />;
    case "reminders": return <RemindersPanel {...common} reminders={state.reminders} />;
    default: return null;
  }
}
