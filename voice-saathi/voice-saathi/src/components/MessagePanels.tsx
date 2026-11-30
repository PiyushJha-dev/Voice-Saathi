import { CheckCheck, Pencil, Send } from "lucide-react";
import { findContact, type Contact } from "../data/contacts";
import type { View } from "../dialog/types";
import { formatTime } from "../i18n";
import type { LanguagePack } from "../i18n/types";
import { Avatar } from "./Avatar";
import { CancelButton, ConfirmButtons, HomeButton } from "./Buttons";
import type { PanelProps } from "./Panel";

function Recipient({ contact, pack }: { contact: Contact; pack: LanguagePack }) {
  return (
    <div className="recipient">
      <Avatar contact={contact} pack={pack} />
      <span><small>{pack.ui.messageTo}</small><strong>{contact.name[pack.id]}</strong></span>
    </div>
  );
}

export function AskMessagePanel({ pack, act, view }: PanelProps & { view: Extract<View, { name: "askMessage" }> }) {
  return (
    <section className="panel">
      <Recipient contact={findContact(view.contactId)} pack={pack} />
      <p className="prompt">{pack.ui.messageWaiting}</p>
      <CancelButton pack={pack} act={act} />
    </section>
  );
}

export function ConfirmMessagePanel({ pack, act, view }: PanelProps & { view: Extract<View, { name: "confirmMessage" }> }) {
  return (
    <section className="panel">
      <Recipient contact={findContact(view.contactId)} pack={pack} />
      <blockquote className="chat" data-testid="draft">{view.body}</blockquote>
      <ConfirmButtons pack={pack} act={act} label={pack.ui.sendBtn} icon={<Send aria-hidden="true" />} />
      <button type="button" className="button wide" onClick={() => act({ type: "changeMessage", now: Date.now() })}>
        <Pencil aria-hidden="true" /> {pack.ui.change}
      </button>
    </section>
  );
}

export function MessageSentPanel({ pack, act, view }: PanelProps & { view: Extract<View, { name: "messageSent" }> }) {
  return (
    <section className="panel" data-testid="sent">
      <Recipient contact={findContact(view.contactId)} pack={pack} />
      <blockquote className="chat">
        {view.body}
        <footer>{formatTime(view.sentAt, pack)} <CheckCheck aria-hidden="true" /> {pack.ui.delivered}</footer>
      </blockquote>
      <p className="demo-tag">{pack.ui.demoMessage}</p>
      <HomeButton pack={pack} act={act} />
    </section>
  );
}
