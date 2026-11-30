import { BellRing } from "lucide-react";
import type { Reminder } from "../dialog/types";
import type { LanguagePack } from "../i18n/types";

export function ReminderAlert({ pack, reminder, onDismiss }: { pack: LanguagePack; reminder: Reminder; onDismiss: () => void }) {
  return (
    <div className="alert" role="alertdialog" aria-labelledby="alert-title">
      <BellRing aria-hidden="true" />
      <strong id="alert-title">{reminder.title || pack.ui.reminderDefault}</strong>
      <button type="button" className="button" onClick={onDismiss}>{pack.ui.dismiss}</button>
    </div>
  );
}
