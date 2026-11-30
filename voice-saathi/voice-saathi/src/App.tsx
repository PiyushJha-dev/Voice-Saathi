import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { askAi, fetchAiEnabled } from "./aiClient";
import { AssistantCard } from "./components/AssistantCard";
import { CallScreen } from "./components/CallScreen";
import { Header } from "./components/Header";
import { History } from "./components/History";
import { HomeCards } from "./components/HomeCards";
import { MicDock } from "./components/MicDock";
import { Panel } from "./components/Panel";
import { ReminderAlert } from "./components/ReminderAlert";
import { chooseGuess, initialState, step } from "./dialog/engine";
import type { DialogEvent, Source } from "./dialog/types";
import { LANGUAGES } from "./i18n";
import type { LanguageId } from "./i18n/types";
import { speakReply, stopSpeaking } from "./speech/tts";
import { useRecognizer, type Alternative } from "./speech/useRecognizer";
import { isReminderList, load, save } from "./storage";

/** Short pause so the user can see what was heard before the app answers. */
const THINKING_MS = 600;

export function App() {
  const [language, setLanguage] = useState<LanguageId>(() =>
    load<LanguageId>("language", "hinglish", (v) => typeof v === "string" && v in LANGUAGES));
  const [sound, setSound] = useState(() => load("sound", true, (v) => typeof v === "boolean"));
  const [bigText, setBigText] = useState(() => load("bigText", false, (v) => typeof v === "boolean"));
  const [state, dispatch] = useReducer(step, null, () => initialState(load("reminders", [], isReminderList)));
  const [heard, setHeard] = useState<string | null>(null);
  const [aiEnabled, setAiEnabled] = useState(false);
  const thinking = useRef<number | undefined>(undefined);
  const view = useRef(state.view);
  view.current = state.view;
  const pack = LANGUAGES[language];

  const clearThinking = useCallback(() => {
    window.clearTimeout(thinking.current);
    setHeard(null);
  }, []);

  /** Sends words (spoken, typed or tapped) to the conversation engine. */
  const understand = useCallback((text: string, confidence: number | null, source: Source) => {
    window.clearTimeout(thinking.current);
    stopSpeaking();
    setHeard(text);
    thinking.current = window.setTimeout(() => {
      setHeard(null);
      dispatch({ type: "utterance", text, confidence, source, now: Date.now(), seed: Math.random() });
    }, THINKING_MS);
  }, []);

  const mic = useRecognizer(pack.recognitionLang, {
    onResult: (guesses: Alternative[]) => {
      const guess = chooseGuess(guesses, view.current, Date.now());
      understand(guess.transcript, guess.confidence, "voice");
    },
    onNothingHeard: () => dispatch({ type: "noSpeech", now: Date.now() }),
  });
  const { abort } = mic;

  /** Button presses win over anything still being listened to or processed. */
  const act = useCallback((event: DialogEvent) => {
    abort();
    clearThinking();
    dispatch(event);
  }, [abort, clearThinking]);

  const toggleMic = () => {
    if (mic.phase !== "idle") return mic.stop();
    clearThinking();
    stopSpeaking(); // so the microphone does not hear the app's own voice
    mic.start();
  };

  const typeCommand = (text: string) => {
    abort();
    understand(text, null, "text");
  };

  // Speak every new reply once.
  const spoken = useRef(0);
  useEffect(() => {
    if (state.replyId === spoken.current) return;
    spoken.current = state.replyId;
    if (sound) speakReply(state.reply, language);
  }, [state.replyId, state.reply, sound, language]);

  useEffect(() => save("language", language), [language]);
  useEffect(() => save("sound", sound), [sound]);
  useEffect(() => save("bigText", bigText), [bigText]);
  useEffect(() => save("reminders", state.reminders), [state.reminders]);
  useEffect(() => {
    document.documentElement.lang = language === "hi" ? "hi" : "en";
    document.documentElement.classList.toggle("big-text", bigText);
  }, [language, bigText]);

  // Braces matter: newer browsers return a value from scrollTo, which React must not receive.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [state.view.name]);

  // Ring reminders that have become due (one per tick).
  useEffect(() => {
    const check = () => {
      const due = state.reminders.find((r) => !r.fired && r.at <= Date.now());
      if (due) dispatch({ type: "reminderDue", id: due.id, now: Date.now() });
    };
    const timer = window.setInterval(check, 2000);
    return () => window.clearInterval(timer);
  }, [state.reminders]);

  // Optional AI helper, used only when the server has a key and the rules did not understand.
  useEffect(() => void fetchAiEnabled().then(setAiEnabled), []);
  useEffect(() => {
    const unclear = state.unclear;
    if (!aiEnabled || unclear?.reason !== "unknown" || state.view.name !== "home") return;
    let current = true;
    void askAi(unclear.heard).then((answer) => {
      if (current && answer) dispatch({ type: "aiResult", heard: unclear.heard, ...answer, now: Date.now() });
    });
    return () => { current = false; };
  }, [aiEnabled, state.unclear, state.view.name]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || view.current.name === "home") return;
      act(view.current.name === "inCall" ? { type: "endCall", now: Date.now() } : { type: "cancel", now: Date.now() });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [act]);

  const atHome = state.view.name === "home";
  const micDock = (
    <MicDock pack={pack} phase={heard !== null ? "processing" : mic.phase} supported={mic.supported}
      error={mic.error} compact={!atHome} onMic={toggleMic} onText={typeCommand} />
  );
  const assistant = (
    <AssistantCard pack={pack} reply={state.reply} history={state.history} unclear={state.unclear}
      heard={heard ?? (mic.interim || null)} onReplay={() => speakReply(state.reply, language)} onText={typeCommand} />
  );

  return (
    <div className={`app${atHome ? "" : " app-busy"}`}>
      <Header pack={pack} sound={sound} bigText={bigText} onLanguage={(id) => { abort(); stopSpeaking(); setLanguage(id); }}
        onSound={() => { if (sound) stopSpeaking(); setSound(!sound); }} onBigText={() => setBigText(!bigText)}
        onHome={() => act({ type: "navigate", to: "home", now: Date.now() })} />
      {state.alert && <ReminderAlert pack={pack} reminder={state.alert} onDismiss={() => dispatch({ type: "dismissAlert" })} />}
      <div className="columns">
        <main className="main">
          {state.view.name !== "inCall" && assistant}
          {!atHome && state.view.name !== "inCall" && <Panel pack={pack} state={state} act={act} />}
          {state.view.name !== "inCall" && micDock}
          {atHome && <HomeCards pack={pack} act={act} onExample={typeCommand} />}
        </main>
        <History pack={pack} turns={state.history} onClear={() => dispatch({ type: "clearHistory" })} />
      </div>
      <footer className="footer">
        <p>{pack.ui.demoNotice}</p>
        <p>{aiEnabled ? pack.ui.aiOn : pack.ui.aiOff}</p>
        <button type="button" className="link-button" onClick={() => act({ type: "resetDemo", now: Date.now() })}>
          {pack.ui.resetDemo}
        </button>
      </footer>
      {state.view.name === "inCall" && (
        <CallScreen pack={pack} view={state.view} assistant={assistant} micDock={micDock}
          onEnd={() => act({ type: "endCall", now: Date.now() })} />
      )}
    </div>
  );
}
