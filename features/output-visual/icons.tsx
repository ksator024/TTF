// output-visual · Linien-Icons (24er Raster, 1.75 Strich, currentColor). Eigene Datei, damit die Karte ohne Icon-Paket auskommt.
import type { ContextItem } from "@/core/contract";

export type IconName = "clock" | "calendar" | "pin" | "people" | "hourglass" | "check" | "x" | "info" | "dot";

const PATHS: Record<IconName, React.ReactNode> = {
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
      <path d="M3.5 9.5h17M8 3v4M16 3v4" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" />
      <circle cx="12" cy="10" r="2.25" />
    </>
  ),
  people: (
    <>
      <circle cx="9" cy="8.5" r="3" />
      <path d="M3.5 19a5.5 5.5 0 0 1 11 0M15.5 5.8a3 3 0 0 1 0 5.4M17.5 14a5.5 5.5 0 0 1 3 5" />
    </>
  ),
  hourglass: <path d="M7 3.5h10M7 20.5h10M8 3.5c0 4 8 4.5 8 8.5s-8 4.5-8 8.5M16 3.5c0 4-8 4.5-8 8.5s8 4.5 8 8.5" />,
  check: <path d="M5 12.5 10 17.5 19 7" />,
  x: <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />,
  info: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5.5M12 7.75v.5" />
    </>
  ),
  dot: <circle cx="12" cy="12" r="3" fill="currentColor" />,
};

export function Icon({ name, className = "size-6" }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
      focusable="false"
    >
      {PATHS[name]}
    </svg>
  );
}

const TIME = /^(wann|zeit|uhrzeit|beginn|start|when|time)$/;
const DATE = /^(datum|tag|termin|date|day)$/;
const PLACE = /^(wo|ort|raum|adresse|treffpunkt|where|place|room|location|address)$/;
const PEOPLE = /^(wer|mit|teilnehmer|team|who|with|attendees|people)$/;

/** Icon aus dem Kontext-Label ableiten; Uhrzeit im Wert gewinnt bei unbekanntem Label. */
export function iconFor(item: Pick<ContextItem, "label" | "value">): IconName {
  const label = item.label.trim().toLowerCase();
  if (TIME.test(label)) return "clock";
  if (DATE.test(label)) return "calendar";
  if (PLACE.test(label)) return "pin";
  if (PEOPLE.test(label)) return "people";
  if (/\b\d{1,2}:\d{2}\b/.test(item.value)) return "clock";
  return "dot";
}
