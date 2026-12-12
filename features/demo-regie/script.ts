// demo-regie · Ablauf der Demo: drei Szenen mit vorbereiteter Nachricht, danach „Normal“ für die Jury.
import type { Situation } from "@/core/contract";

export type Scene = { situation: Situation; label: string; autoAnswer: boolean };

/** Reihenfolge der Szenen. Franz wird beim Wechsel auf `situation` gesetzt. */
export const SCENES: Scene[] = [
  { situation: "driving", label: "Auto", autoAnswer: false }, // Info, keine Antwort – weiter, wenn das Memo fertig ist
  { situation: "meeting", label: "Meeting", autoAnswer: true },
  { situation: "busy", label: "Sport", autoAnswer: true },
  { situation: "default", label: "Normal · Jury", autoAnswer: false },
];

/** Was Fabio „tippt“ – je Szene ein Text (Index wie SCENES). Normal hat keinen. */
export const DEFAULT_SCRIPT: string[] = [
  "Morning Franz! The sensor housings from Stuttgart passed TÜV. Delivery is Thursday, 1,200 units. Nothing to do, just FYI.",
  "Hey Franz, quick one: can we sign off the order today? It's about 22,000 euros. Yes or no?",
  "Supplier offers 5% off if we take 2,000 units instead of 1,200. Go for it?",
];
