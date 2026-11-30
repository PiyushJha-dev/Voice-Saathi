import { AlarmClock, BookUser, MessageCircle, Phone, Video, Zap } from "lucide-react";
import type { DialogEvent } from "../dialog/types";
import type { LanguagePack } from "../i18n/types";

interface Props {
  pack: LanguagePack;
  act: (event: DialogEvent) => void;
  onExample: (text: string) => void;
}

export function HomeCards({ pack, act, onExample }: Props) {
  const cards = [
    { action: "call", label: pack.ui.cardCall, Icon: Phone },
    { action: "video", label: pack.ui.cardVideo, Icon: Video },
    { action: "bill", label: pack.ui.cardBill, Icon: Zap },
    { action: "message", label: pack.ui.cardMessage, Icon: MessageCircle },
  ] as const;

  return (
    <>
      <nav className="cards">
        {cards.map(({ action, label, Icon }) => (
          <button key={action} type="button" className={`card card-${action}`} onClick={() => act({ type: "start", action, now: Date.now() })}>
            <Icon aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </nav>
      <div className="shortcuts">
        <button type="button" className="button" onClick={() => act({ type: "navigate", to: "contacts", now: Date.now() })}>
          <BookUser aria-hidden="true" /> {pack.ui.contacts}
        </button>
        <button type="button" className="button" onClick={() => act({ type: "navigate", to: "reminders", now: Date.now() })}>
          <AlarmClock aria-hidden="true" /> {pack.ui.reminders}
        </button>
      </div>
      <section className="examples">
        <h2>{pack.ui.examplesTitle}</h2>
        <ul>
          {pack.examples.map((example) => (
            <li key={example}>
              <button type="button" onClick={() => onExample(example)}>“{example}”</button>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
