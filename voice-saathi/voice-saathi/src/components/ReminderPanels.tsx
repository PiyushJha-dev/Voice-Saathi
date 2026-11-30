import { AlarmClock, Trash2 } from "lucide-react";
import type { Reminder, View } from "../dialog/types";
import { formatWhen, renderReply } from "../i18n";
import { CancelButton, ConfirmButtons, HomeButton } from "./Buttons";
import type { PanelProps } from "./Panel";

export function AskTimePanel({ pack, act }: PanelProps) {
  return (
    <section className="panel">
      <h2 className="with-icon"><AlarmClock aria-hidden="true" /> {pack.ui.reminderTitle}</h2>
      <p className="prompt">{renderReply({ key: "askTime" }, pack)}</p>
      <CancelButton pack={pack} act={act} />
    </section>
  );
}

export function ConfirmReminderPanel({ pack, act, view }: PanelProps & { view: Extract<View, { name: "confirmReminder" }> }) {
  return (
    <section className="panel center" data-testid="reminder-confirm">
      <AlarmClock className="success-icon" aria-hidden="true" />
      <h2>{view.title || pack.ui.reminderDefault}</h2>
      <p className="prompt">{formatWhen(view.at, pack)}</p>
      <p className="muted">{pack.ui.reminderNote}</p>
      <ConfirmButtons pack={pack} act={act} label={pack.ui.saveBtn} />
    </section>
  );
}

export function RemindersPanel({ pack, act, reminders }: PanelProps & { reminders: Reminder[] }) {
  return (
    <section className="panel">
      <h2>{pack.ui.reminders}</h2>
      {reminders.length === 0 && <p className="muted">{pack.ui.noReminders}</p>}
      <ul className="contact-list">
        {reminders.map((reminder) => (
          <li key={reminder.id} className={reminder.fired ? "done" : ""}>
            <AlarmClock aria-hidden="true" />
            <span className="contact-name">
              <strong>{reminder.title || pack.ui.reminderDefault}</strong>
              <small>{formatWhen(reminder.at, pack)}</small>
            </span>
            <button type="button" className="button round" aria-label={`${pack.ui.remove}: ${reminder.title || pack.ui.reminderDefault}`}
              onClick={() => act({ type: "deleteReminder", id: reminder.id })}>
              <Trash2 aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      <p className="muted">{pack.ui.reminderNote}</p>
      <HomeButton pack={pack} act={act} />
    </section>
  );
}
