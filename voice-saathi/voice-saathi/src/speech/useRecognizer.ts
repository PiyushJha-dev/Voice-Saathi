// A small React hook around the Web Speech API (SpeechRecognition).
import { useCallback, useEffect, useRef, useState } from "react";

export interface Alternative {
  transcript: string;
  confidence: number;
}
export type MicError = "denied" | "network" | "missing" | "other";
export type MicPhase = "idle" | "listening" | "processing";

interface RecognitionEvent {
  resultIndex: number;
  results: ArrayLike<ArrayLike<Alternative> & { isFinal: boolean }>;
}
interface Recognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onspeechend: (() => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type RecognitionClass = new () => Recognition;

function recognitionClass(): RecognitionClass | undefined {
  const scope = window as unknown as { SpeechRecognition?: RecognitionClass; webkitSpeechRecognition?: RecognitionClass };
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition;
}

interface Handlers {
  onResult: (alternatives: Alternative[]) => void;
  onNothingHeard: () => void;
}

export function useRecognizer(lang: string, handlers: Handlers) {
  const supported = recognitionClass() !== undefined;
  const [phase, setPhase] = useState<MicPhase>("idle");
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<MicError | null>(null);
  const active = useRef<Recognition | null>(null);
  const latest = useRef(handlers);
  latest.current = handlers;

  /** Stops listening and ignores anything still on its way. */
  const abort = useCallback(() => {
    const recognition = active.current;
    active.current = null;
    recognition?.abort();
    setPhase("idle");
    setInterim("");
  }, []);

  /** Stops listening but keeps what has been heard so far. */
  const stop = useCallback(() => active.current?.stop(), []);

  const start = useCallback(() => {
    const Class = recognitionClass();
    if (!Class) return;
    abort();
    const recognition = new Class();
    recognition.lang = lang;
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 3;
    let delivered = false;
    let failed = false;

    recognition.onresult = (event) => {
      if (active.current !== recognition || delivered) return;
      const result = event.results[event.results.length - 1];
      if (!result.isFinal) {
        setInterim(Array.from(event.results, (r) => r[0].transcript).join(" "));
        return;
      }
      delivered = true;
      latest.current.onResult(Array.from(result, (a) => ({ transcript: a.transcript, confidence: a.confidence })));
    };
    recognition.onspeechend = () => active.current === recognition && setPhase("processing");
    recognition.onerror = (event) => {
      if (active.current !== recognition || event.error === "aborted" || event.error === "no-speech") return;
      failed = true;
      setError(
        event.error === "not-allowed" || event.error === "service-not-allowed" ? "denied"
          : event.error === "network" ? "network"
            : event.error === "audio-capture" ? "missing" : "other",
      );
    };
    recognition.onend = () => {
      if (active.current !== recognition) return;
      active.current = null;
      setPhase("idle");
      setInterim("");
      if (!delivered && !failed) latest.current.onNothingHeard();
    };

    active.current = recognition;
    setError(null);
    setPhase("listening");
    try {
      recognition.start();
    } catch {
      active.current = null;
      setPhase("idle");
      setError("other");
    }
  }, [abort, lang]);

  useEffect(() => abort, [abort]);

  return { supported, phase, interim, error, start, stop, abort };
}
