"use client";
// messenger · Moduswechsel unübersehbar: Banner über die volle Breite, sobald sich die eigene Situation ändert.
import { useEffect, useRef, useState } from "react";
import type { Situation } from "@/core/contract";
import { MIcon, type MIconName } from "./icons";
import { modeInfo } from "./model";

const SIT_ICON: Record<Situation, MIconName> = { default: "desk", meeting: "meeting", driving: "move", busy: "busy" };
const SHOW_MS = 6000;

/** „Modus: Meeting · Ausgabe: Einzeiler · Antwort: Ja/Nein-Tipp“ (#185). */
export function ModeLine({ info, className }: { info: ReturnType<typeof modeInfo>; className?: string }) {
  const parts: [string, string][] = [["Modus", info.mode], ["Ausgabe", info.output], ["Antwort", info.input]];
  return (
    <span className={`flex flex-wrap gap-x-2 gap-y-0.5 font-medium text-white ${className ?? ""}`}>
      {parts.map(([k, v], i) => (
        <span key={k} className="whitespace-nowrap">
          {i > 0 && <span aria-hidden="true" className="mr-2 text-white/50">·</span>}
          <span className="font-normal text-brand-dot">{k}:</span> {v}
        </span>
      ))}
    </span>
  );
}

export function ModeBanner({ situation, needs }: { situation: Situation; needs?: readonly string[] }) {
  const prev = useRef<Situation | null>(null);
  const [shown, setShown] = useState<Situation | null>(null);

  useEffect(() => {
    if (prev.current !== null && prev.current !== situation) setShown(situation);
    prev.current = situation;
  }, [situation]);

  useEffect(() => {
    if (!shown) return;
    const t = window.setTimeout(() => setShown(null), SHOW_MS);
    return () => window.clearTimeout(t);
  }, [shown]);

  if (!shown) return null;
  const m = modeInfo(shown, needs);
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-[max(env(safe-area-inset-top),12px)]">
      <button
        type="button"
        role="status"
        aria-live="assertive"
        onClick={() => setShown(null)}
        className="meant-mode-in pointer-events-auto relative w-full max-w-[560px] overflow-hidden rounded-[24px] bg-brand-green px-5 py-4 text-left text-white shadow-card"
      >
        <span className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[.1em] text-brand-dot">
          <span aria-hidden="true" className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full rounded-full bg-brand-dot opacity-70 motion-safe:animate-ping" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-brand-dot" />
          </span>
          Modus gewechselt
        </span>
        <span className="mt-2 flex items-center gap-3.5">
          <span className="flex h-14 w-14 flex-none items-center justify-center rounded-full bg-brand-dot text-brand-green">
            <MIcon name={SIT_ICON[shown]} size={28} />
          </span>
          <span className="text-[28px] font-semibold leading-8 tracking-[-.02em]">{m.mode}</span>
        </span>
        <span className="mt-3 grid gap-1.5 text-[15px] leading-5">
          <span>
            <span className="text-brand-dot">Erkannt durch</span> {m.source}
            <span className="ml-1.5 rounded-full bg-white/12 px-1.5 py-px text-[11px] text-white/80">Demo-Signal</span>
          </span>
          <ModeLine info={m} />
        </span>
        <span aria-hidden="true" className="meant-mode-bar absolute inset-x-0 bottom-0 h-1 origin-left bg-brand-dot/70" />
        <style>{`
          .meant-mode-in { animation: meantModeIn 240ms cubic-bezier(.2,.8,.2,1) both; }
          .meant-mode-bar { animation: meantModeBar ${SHOW_MS}ms linear both; }
          @keyframes meantModeIn { from { opacity: 0; transform: translateY(-16px) scale(.98); } to { opacity: 1; transform: none; } }
          @keyframes meantModeBar { from { transform: scaleX(1); } to { transform: scaleX(0); } }
          @media (prefers-reduced-motion: reduce) { .meant-mode-in { animation: none; } .meant-mode-bar { animation: none; transform: scaleX(0); } }
        `}</style>
      </button>
    </div>
  );
}
