/** Gemeinsame Basistypen des Vertrags. */

/** ISO-8601-Zeitstempel, z. B. "2026-12-17T10:00:00+01:00". */
export type IsoDateTime = string;

/** BCP-47-Sprachcode, z. B. "de", "en", "de-AT". */
export type LanguageCode = string;

export type ProfileId = string;
export type IntentId = string;
export type ReplyId = string;

/** Medium, über das etwas eingegeben bzw. ausgegeben wird. Neues Medium = hier ergänzen (Core, A). */
export type Medium = "text" | "speech" | "gesture" | "button" | "visual";

/** Emotion/Ton des Absenders – bleibt immer erhalten. */
export interface Emotion {
  /** Freie Beschreibung, z. B. "locker, etwas eilig". */
  label: string;
  /** 0 = neutral … 1 = sehr stark. */
  intensity: number;
}

/** Original der Eingabe – jeder Empfänger kann es öffnen. */
export interface Original {
  /** Text bzw. Transkript. */
  text: string;
  /** URL zur Original-Audioaufnahme (Supabase Storage), falls gesprochen. */
  audioUrl?: string;
  /** Eingabemedium. */
  medium: Medium;
  /** Sprache des Originals. */
  language?: LanguageCode;
}
