import { Phone, Video } from "lucide-react";
import { CONTACTS, findContact } from "../data/contacts";
import type { View } from "../dialog/types";
import { Avatar, Profile } from "./Avatar";
import { CancelButton, ConfirmButtons, HomeButton } from "./Buttons";
import type { PanelProps } from "./Panel";

export function PickPanel({ pack, act, view }: PanelProps & { view: Extract<View, { name: "pick" }> }) {
  return (
    <section className="panel">
      <h2>{view.similar ? pack.ui.didYouMean : pack.ui.chooseName}</h2>
      <ul className="people">
        {view.ids.map(findContact).map((contact) => (
          <li key={contact.id}>
            <button type="button" className="person" onClick={() => act({ type: "choose", contactId: contact.id, now: Date.now() })}>
              <Avatar contact={contact} pack={pack} />
              <span><strong>{contact.name[pack.id]}</strong><small>{contact.relation[pack.id]}</small></span>
            </button>
          </li>
        ))}
      </ul>
      <CancelButton pack={pack} act={act} />
    </section>
  );
}

export function ContactsPanel({ pack, act }: PanelProps) {
  return (
    <section className="panel">
      <h2>{pack.ui.contacts}</h2>
      <ul className="contact-list">
        {CONTACTS.map((contact) => (
          <li key={contact.id}>
            <Avatar contact={contact} pack={pack} />
            <span className="contact-name">
              <strong>{contact.name[pack.id]}</strong>
              <small>{contact.relation[pack.id]}, •••• {contact.lastDigits}</small>
            </span>
            {(["call", "video"] as const).map((action) => (
              <button key={action} type="button" className="button round yes"
                aria-label={`${action === "call" ? pack.ui.callBtn : pack.ui.videoBtn}: ${contact.name[pack.id]}`}
                onClick={() => act({ type: "start", action, contactId: contact.id, now: Date.now() })}>
                {action === "call" ? <Phone aria-hidden="true" /> : <Video aria-hidden="true" />}
              </button>
            ))}
          </li>
        ))}
      </ul>
      <HomeButton pack={pack} act={act} />
    </section>
  );
}

export function ConfirmCallPanel({ pack, act, view }: PanelProps & { view: Extract<View, { name: "confirmCall" }> }) {
  const video = view.kind === "video";
  return (
    <section className="panel center">
      <h2>{video ? pack.ui.videoQuestion : pack.ui.callQuestion}</h2>
      <Profile contact={findContact(view.contactId)} pack={pack} />
      <ConfirmButtons pack={pack} act={act} label={video ? pack.ui.videoBtn : pack.ui.callBtn}
        icon={video ? <Video aria-hidden="true" /> : <Phone aria-hidden="true" />} />
    </section>
  );
}
