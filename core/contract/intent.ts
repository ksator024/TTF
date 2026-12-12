import type { Emotion, IntentId, IsoDateTime, LanguageCode, Original, ProfileId } from "./common";

/**
 * Art der Absicht:
 * - yes_no: Ja/Nein-Frage (z. B. „passt Do 10:00?“)
 * - choice: Auswahl aus Optionen
 * - info:   reine Information, keine Antwort nötig
 */
export type IntentKind = "yes_no" | "choice" | "info";

/** Option bei `kind: "choice"`. */
export interface IntentOption {
  id: string;
  label: string;
}

/** Kontext-Eintrag, z. B. { label: "Raum", value: "Raum 2", icon: "📍" }. */
export interface ContextItem {
  label: string;
  value: string;
  /** Optionales Emoji/Icon für visuelle Darstellungen. */
  icon?: string;
}

/** Strukturierte Absicht – Ergebnis von intent-extract, Grundlage jeder Darstellung. */
export interface Intent {
  id: IntentId;
  kind: IntentKind;
  /** Kurzes Thema, z. B. "Projektmeeting". */
  topic: string;
  /** Kernfrage/-aussage in einem Satz, z. B. "Passt dir Donnerstag 10:00?". */
  summary: string;
  /** Frist für die Antwort. */
  deadline?: IsoDateTime;
  /** Weitere Details (Ort, Zeit …). */
  context: ContextItem[];
  /** Nur bei `kind: "choice"`. */
  options?: IntentOption[];
  emotion: Emotion;
  original: Original;
  /** Sprache, in der `topic`/`summary`/`context` formuliert sind. */
  language: LanguageCode;
  senderId: ProfileId;
  recipientIds: ProfileId[];
  createdAt: IsoDateTime;
  /** true = Notfall-Fallback statt Live-LLM → in der UI sichtbar markieren. */
  isFallback?: boolean;
}
