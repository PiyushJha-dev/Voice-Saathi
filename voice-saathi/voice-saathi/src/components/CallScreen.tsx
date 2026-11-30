import { useEffect, useRef, useState, type ReactNode } from "react";
import { Camera, CameraOff, MicOff, PhoneOff, Volume2 } from "lucide-react";
import { findContact } from "../data/contacts";
import type { View } from "../dialog/types";
import type { LanguagePack } from "../i18n/types";
import { Profile } from "./Avatar";

const RINGING_SECONDS = 3;

export const clock = (seconds: number) =>
  `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

/** Optional preview of the user's own camera. It never leaves the device. */
function SelfView({ pack }: { pack: LanguagePack }) {
  const [on, setOn] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!on) return;
    let stream: MediaStream | null = null;
    let closed = false;
    const open = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true });
        if (closed) return stream.getTracks().forEach((t) => t.stop());
        if (video.current) video.current.srcObject = stream;
      } catch {
        setBlocked(true);
        setOn(false);
      }
    };
    void open();
    return () => {
      closed = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [on]);

  return (
    <div className="self">
      {on && <video ref={video} autoPlay muted playsInline />}
      <button type="button" onClick={() => { setBlocked(false); setOn(!on); }}>
        {on ? <CameraOff aria-hidden="true" /> : <Camera aria-hidden="true" />}
        {on ? pack.ui.cameraOff : pack.ui.cameraOn}
      </button>
      {blocked && <p role="alert">{pack.ui.cameraBlocked}</p>}
    </div>
  );
}

interface Props {
  pack: LanguagePack;
  view: Extract<View, { name: "inCall" }>;
  assistant: ReactNode;
  micDock: ReactNode;
  onEnd: () => void;
}

/** Simulated voice or video call with a ringing stage, timer and end button. */
export function CallScreen({ pack, view, assistant, micDock, onEnd }: Props) {
  const contact = findContact(view.contactId);
  const [now, setNow] = useState(() => Date.now());
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(false);
  const endButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    endButton.current?.focus();
    const timer = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, []);

  const elapsed = Math.max(0, Math.floor((now - view.startedAt) / 1000));
  const connected = elapsed >= RINGING_SECONDS;
  const video = view.kind === "video";

  return (
    <div className={`call ${video ? "call-video" : "call-voice"} ${connected ? "connected" : "ringing"}`}
      role="dialog" aria-modal="true" aria-label={contact.name[pack.id]} data-testid="call-screen">
      <div className="call-body">
        <p className="call-state">
          {connected ? pack.ui.connected : pack.ui.ringing}
          {connected && <span className="timer" data-testid="timer">{clock(elapsed - RINGING_SECONDS)}</span>}
        </p>
        <div className="call-person">
          <Profile contact={contact} pack={pack} />
        </div>
        {video && <SelfView pack={pack} />}
        <p className="demo-tag">{pack.ui.demoCall}</p>
        <div className="call-controls">
          <button type="button" aria-pressed={muted} onClick={() => setMuted(!muted)}>
            <MicOff aria-hidden="true" /> {pack.ui.mute}
          </button>
          <button type="button" ref={endButton} className="end" onClick={onEnd}>
            <PhoneOff aria-hidden="true" /> {pack.ui.endCall}
          </button>
          <button type="button" aria-pressed={speaker} onClick={() => setSpeaker(!speaker)}>
            <Volume2 aria-hidden="true" /> {pack.ui.speaker}
          </button>
        </div>
        <div className="call-voice-control">
          {assistant}
          {micDock}
        </div>
      </div>
    </div>
  );
}
