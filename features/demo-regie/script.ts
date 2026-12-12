// demo-regie · Ablauf der Demo: drei Szenen mit vorbereiteter Nachricht, danach auf Knopfdruck die Schluss-Slide.
import type { Situation } from "@/core/contract";

export type Scene = { situation: Situation; label: string; waitForReply: boolean };

/** Reihenfolge der Szenen. Fabio (Empfänger) wird beim Wechsel auf `situation` gesetzt. */
export const SCENES: Scene[] = [
  { situation: "driving", label: "Car", waitForReply: false }, // Info – weiter, wenn das Memo fertig ist
  { situation: "meeting", label: "Meeting", waitForReply: true },
  { situation: "busy", label: "Workout", waitForReply: true },
];

/** Was Franz (Deutsch) einfügt und sendet – je Szene ein Text (Index wie SCENES). Fabio bekommt es auf Englisch. */
export const DEFAULT_SCRIPT: string[] = [
  "Morgen Fabio! Die Sensorgehäuse aus Stuttgart haben den TÜV bestanden. Lieferung am Donnerstag, 1.200 Stück. Du musst nichts tun, nur zur Info.",
  "Hey Fabio, kurz: Können wir die Bestellung heute freigeben? Sind etwa 22.000 Euro. Ja oder nein?",
  "Der Lieferant gibt 5 % Rabatt, wenn wir 2.000 statt 1.200 Stück nehmen. Sollen wir?",
];

/**
 * Was Fabio „live“ tippt: drückt er im Eingabefeld beliebige Tasten, erscheint Zeile für Zeile dieser Text
 * (3 Zeichen pro Taste, Enter vervollständigt und sendet). Nach dem Senden kommt die nächste Zeile dran.
 */
export const FABIO_LINES: string[] = [
  "Thanks, great news! Thursday works.",
  "Sorry, still in a meeting.",
  "Great, let's do it!",
];

/** Schluss-Slide: Bild unter /public (später ablegen) oder per `?slide=<url>`. Fehlt es, kommt ein Platzhalter. */
export const SLIDE_SRC = "/demo-slide.png";
