import { Check, House, X } from "lucide-react";
import type { ReactNode } from "react";
import type { PanelProps } from "./Panel";

/** The large "yes" and "cancel" pair shown before any action. */
export function ConfirmButtons({ pack, act, label, icon }: PanelProps & { label: string; icon?: ReactNode }) {
  return (
    <div className="choices">
      <button type="button" className="button yes" onClick={() => act({ type: "confirm", now: Date.now(), seed: Math.random() })}>
        {icon ?? <Check aria-hidden="true" />} {label}
      </button>
      <CancelButton pack={pack} act={act} />
    </div>
  );
}

export function CancelButton({ pack, act }: PanelProps) {
  return (
    <button type="button" className="button no" onClick={() => act({ type: "cancel", now: Date.now() })}>
      <X aria-hidden="true" /> {pack.ui.cancel}
    </button>
  );
}

export function HomeButton({ pack, act }: PanelProps) {
  return (
    <button type="button" className="button primary wide" onClick={() => act({ type: "navigate", to: "home", now: Date.now() })}>
      <House aria-hidden="true" /> {pack.ui.home}
    </button>
  );
}
