import type { Contact } from "../data/contacts";
import type { LanguagePack } from "../i18n/types";

export function Avatar({ contact, pack, large = false }: { contact: Contact; pack: LanguagePack; large?: boolean }) {
  return (
    <span className={`avatar${large ? " avatar-large" : ""}`} style={{ background: contact.color }} aria-hidden="true">
      {Array.from(contact.name[pack.id])[0]}
    </span>
  );
}

/** Photo-style profile with the number hidden except for its last digits. */
export function Profile({ contact, pack }: { contact: Contact; pack: LanguagePack }) {
  return (
    <div className="profile">
      <Avatar contact={contact} pack={pack} large />
      <strong>{contact.name[pack.id]}</strong>
      <span>{contact.relation[pack.id]}</span>
      <span className="number">•••••• {contact.lastDigits}</span>
    </div>
  );
}
