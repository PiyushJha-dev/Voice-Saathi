// Spoken replies through the browser's SpeechSynthesis API.
import type { Reply } from "../dialog/types";
import { LANGUAGES, renderReply } from "../i18n";
import type { LanguageId } from "../i18n/types";

export const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window;

/** Prefers an Indian voice for the language, then any voice of that language. */
function findVoice(lang: string): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  const clean = (v: SpeechSynthesisVoice) => v.lang.replace("_", "-").toLowerCase();
  return voices.find((v) => clean(v) === lang.toLowerCase())
    ?? voices.find((v) => clean(v).startsWith(lang.slice(0, 2).toLowerCase()));
}

export function stopSpeaking() {
  if (canSpeak()) window.speechSynthesis.cancel();
}

export function speakReply(reply: Reply, language: LanguageId) {
  if (!canSpeak()) return;
  // A Hindi voice pronounces Hinglish far better when given Devanagari text.
  const useHindi = language === "hinglish" && findVoice("hi-IN") !== undefined;
  const pack = LANGUAGES[useHindi ? "hi" : language];
  const utterance = new SpeechSynthesisUtterance(renderReply(reply, pack));
  utterance.lang = pack.speechLang;
  utterance.voice = findVoice(pack.speechLang) ?? null;
  utterance.rate = 0.9; // a little slower for comfortable listening
  stopSpeaking();
  window.speechSynthesis.speak(utterance);
}
