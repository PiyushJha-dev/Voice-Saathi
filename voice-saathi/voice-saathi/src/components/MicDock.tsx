import { useState, type FormEvent } from "react";
import { LoaderCircle, Mic, MicOff, Send, Square } from "lucide-react";
import type { LanguagePack } from "../i18n/types";
import type { MicError, MicPhase } from "../speech/useRecognizer";

interface Props {
  pack: LanguagePack;
  phase: MicPhase;
  supported: boolean;
  error: MicError | null;
  compact: boolean;
  onMic: () => void;
  onText: (text: string) => void;
}

const ERROR_KEYS = { denied: "micDenied", network: "micNetwork", missing: "micMissing", other: "micError" } as const;

/** The large microphone button plus the typing fallback. */
export function MicDock({ pack, phase, supported, error, compact, onMic, onText }: Props) {
  const [text, setText] = useState("");
  const status = phase === "listening" ? pack.ui.listening : phase === "processing" ? pack.ui.processing : pack.ui.tapToSpeak;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim()) return;
    onText(text.trim());
    setText("");
  };

  return (
    <section className={`dock${compact ? " dock-compact" : ""}`}>
      {!supported && <p className="notice" role="alert">{pack.ui.noMic}</p>}
      {supported && (
        <>
          <div className={`mic-stage ${phase}`}>
            <button type="button" className="mic" onClick={onMic}
              aria-label={phase === "listening" ? pack.ui.stopListening : pack.ui.tapToSpeak}>
              {phase === "listening" ? <Square className="mic-stop" /> : phase === "processing" ? <LoaderCircle className="spin" /> : <Mic />}
            </button>
          </div>
          <p className="mic-status" role="status">{status}</p>
        </>
      )}
      {error && <p className="notice" role="alert"><MicOff aria-hidden="true" /> {pack.ui[ERROR_KEYS[error]]}</p>}
      <form className="typing" onSubmit={submit}>
        <label htmlFor="command">{pack.ui.typeLabel}</label>
        <div className="input-row">
          <input id="command" value={text} placeholder={pack.ui.typePlaceholder} autoComplete="off"
            onChange={(e) => setText(e.target.value)} />
          <button type="submit" className="button primary" aria-label={pack.ui.send}><Send aria-hidden="true" /></button>
        </div>
      </form>
    </section>
  );
}
