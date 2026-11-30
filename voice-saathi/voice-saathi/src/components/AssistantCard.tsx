import { useEffect, useState, type FormEvent } from "react";
import { Volume2 } from "lucide-react";
import type { DialogState, Reply, Turn } from "../dialog/types";
import { renderReply } from "../i18n";
import type { LanguagePack } from "../i18n/types";

interface Props {
  pack: LanguagePack;
  reply: Reply;
  history: Turn[];
  unclear: DialogState["unclear"];
  /** Words being processed right now. */
  heard: string | null;
  onReplay: () => void;
  onText: (text: string) => void;
}

/** Shows what the user said and what Saathi answers. */
export function AssistantCard({ pack, reply, history, unclear, heard, onReplay, onText }: Props) {
  // Show the user's words only while the current reply is the answer to them.
  const previous = history[history.length - 2];
  const said = heard ?? (previous?.who === "user" ? previous.text : null);
  const [correction, setCorrection] = useState("");
  useEffect(() => setCorrection(unclear?.heard ?? ""), [unclear]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (correction.trim()) onText(correction.trim());
  };

  return (
    <section className="assistant">
      {said && (
        <p className="said" data-testid="heard">
          <span>{pack.ui.youSaid}:</span> “{said}”
        </p>
      )}
      <div className={`bubble${unclear ? " bubble-warn" : ""}`}>
        <p aria-live="polite" data-testid="reply">{renderReply(reply, pack)}</p>
        <button type="button" className="replay" onClick={onReplay}>
          <Volume2 aria-hidden="true" /> {pack.ui.hearAgain}
        </button>
      </div>
      {unclear?.heard && heard === null && (
        <form className="correction" onSubmit={submit}>
          <label htmlFor="correction">{pack.ui.correctIt}</label>
          <div className="input-row">
            <input id="correction" value={correction} onChange={(e) => setCorrection(e.target.value)} />
            <button type="submit" className="button primary">{pack.ui.send}</button>
          </div>
        </form>
      )}
    </section>
  );
}
