// demo-regie · Ablauf der Demo: drei Szenen mit vorbereiteter Nachricht, danach „Normal“ für die Jury.
import type { Situation } from "@/core/contract";

export type Scene = { situation: Situation; label: string; waitForReply: boolean };

/** Reihenfolge der Szenen. Fabio (Empfänger) wird beim Wechsel auf `situation` gesetzt. */
export const SCENES: Scene[] = [
  { situation: "driving", label: "Auto", waitForReply: false }, // Info – weiter, wenn das Memo fertig ist
  { situation: "meeting", label: "Meeting", waitForReply: true },
  { situation: "busy", label: "Sport", waitForReply: true },
  { situation: "default", label: "Normal · Jury", waitForReply: false },
];

/** Was Franz tippt und sendet – je Szene ein Text (Index wie SCENES). Normal hat keinen. */
export const DEFAULT_SCRIPT: string[] = [
  "Morning Fabio! The sensor housings from Stuttgart passed TÜV. Delivery is Thursday, 1,200 units. Nothing to do, just FYI.",
  "Hey Fabio, quick one: can we sign off the order today? It's about 22,000 euros. Yes or no?",
  "Supplier offers 5% off if we take 2,000 units instead of 1,200. Go for it?",
];
