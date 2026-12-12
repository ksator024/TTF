// demo-regie · Ablauf der Demo: drei Szenen mit vorbereiteter Nachricht, danach auf Knopfdruck die Schluss-Slide.
import type { Situation } from "@/core/contract";

export type Scene = { situation: Situation; label: string; waitForReply: boolean };

/** Reihenfolge der Szenen. Fabio (Empfänger) wird beim Wechsel auf `situation` gesetzt. */
export const SCENES: Scene[] = [
  { situation: "driving", label: "Auto", waitForReply: false }, // Info – weiter, wenn das Memo fertig ist
  { situation: "meeting", label: "Meeting", waitForReply: true },
  { situation: "busy", label: "Sport", waitForReply: true },
];

/** Was Franz tippt und sendet – je Szene ein Text (Index wie SCENES).  */
export const DEFAULT_SCRIPT: string[] = [
  "Morning Fabio! The sensor housings from Stuttgart passed TÜV. Delivery is Thursday, 1,200 units. Nothing to do, just FYI.",
  "Hey Fabio, quick one: can we sign off the order today? It's about 22,000 euros. Yes or no?",
  "Supplier offers 5% off if we take 2,000 units instead of 1,200. Go for it?",
];

/**
 * Was Fabio „live“ tippt: drückt er im Eingabefeld beliebige Tasten, erscheint Zeile für Zeile dieser Text
 * (3 Zeichen pro Taste, Enter vervollständigt und sendet). Nach dem Senden kommt die nächste Zeile dran.
 */
export const FABIO_LINES: string[] = [
  "Danke, super Nachricht! Dann passt Donnerstag.",
  "Sorry, sitze gerade noch im Meeting.",
  "Top, machen wir so!",
];

/** Schluss-Slide: Bild unter /public (später ablegen) oder per `?slide=<url>`. Fehlt es, kommt ein Platzhalter. */
export const SLIDE_SRC = "/demo-slide.png";
