import { ALargeSmall, Mic, Volume2, VolumeX } from "lucide-react";
import { LANGUAGES } from "../i18n";
import type { LanguageId, LanguagePack } from "../i18n/types";

interface Props {
  pack: LanguagePack;
  sound: boolean;
  bigText: boolean;
  onLanguage: (id: LanguageId) => void;
  onSound: () => void;
  onBigText: () => void;
  onHome: () => void;
}

export function Header({ pack, sound, bigText, onLanguage, onSound, onBigText, onHome }: Props) {
  return (
    <header className="header">
      <button type="button" className="brand" onClick={onHome}>
        <span className="brand-mark" aria-hidden="true"><Mic size={26} /></span>
        <span>
          <strong>Voice Saathi</strong>
          <small>{pack.ui.tagline}</small>
        </span>
      </button>
      <div className="languages" role="group" aria-label={pack.ui.language}>
        {Object.values(LANGUAGES).map((option) => (
          <button key={option.id} type="button" aria-pressed={option.id === pack.id} onClick={() => onLanguage(option.id)}>
            {option.label}
          </button>
        ))}
      </div>
      <div className="tools">
        <button type="button" className="tool" aria-pressed={sound} onClick={onSound}
          aria-label={sound ? pack.ui.soundOn : pack.ui.soundOff} title={sound ? pack.ui.soundOn : pack.ui.soundOff}>
          {sound ? <Volume2 /> : <VolumeX />}
        </button>
        <button type="button" className="tool" aria-pressed={bigText} onClick={onBigText} aria-label={pack.ui.textSize} title={pack.ui.textSize}>
          <ALargeSmall />
        </button>
      </div>
    </header>
  );
}
