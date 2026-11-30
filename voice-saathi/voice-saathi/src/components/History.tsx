import { useEffect, useRef } from "react";
import { Trash2 } from "lucide-react";
import type { Turn } from "../dialog/types";
import { formatTime, renderReply } from "../i18n";
import type { LanguagePack } from "../i18n/types";

interface Props {
  pack: LanguagePack;
  turns: Turn[];
  onClear: () => void;
}

/** Conversation history. It is kept only until the page is closed. */
export function History({ pack, turns, onClear }: Props) {
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [turns.length]);

  return (
    <aside className="history" aria-labelledby="history-title">
      <div className="history-head">
        <h2 id="history-title">{pack.ui.history}</h2>
        {turns.length > 0 && (
          <button type="button" className="link-button" onClick={onClear}><Trash2 aria-hidden="true" /> {pack.ui.clear}</button>
        )}
      </div>
      {turns.length === 0 ? (
        <p className="muted">{pack.ui.noHistory}</p>
      ) : (
        <ol ref={list}>
          {turns.map((turn) => (
            <li key={turn.id} className={`turn turn-${turn.who}`}>
              <span className="turn-who">{turn.who === "user" ? pack.ui.you : pack.ui.saathi}, {formatTime(turn.at, pack)}</span>
              <p>{turn.reply ? renderReply(turn.reply, pack) : turn.text}</p>
            </li>
          ))}
        </ol>
      )}
    </aside>
  );
}
