import type { LanguageCode, ProfileId } from "./common";

/** Aktuelle Situation – manuell gesetzt wie ein Status. */
export type Situation = "default" | "meeting" | "driving" | "busy";

/** Bevorzugte Wahrnehmung, z. B. "visual" für gehörlose Profile. */
export type Need = "text" | "audio" | "visual";

/** Bevorzugter Detailgrad. */
export type Verbosity = "short" | "long";

/** Lebensbereich für die Sprachwahl. */
export type LifeContext = "work" | "private";

/** Wie eine Nachricht in einer Situation ankommen soll (z. B. aus dem Medium-Quiz). */
export interface MediumPreference {
  need: Need;
  verbosity: Verbosity;
}

export interface Profile {
  id: ProfileId;
  /** Anzeigename – Personennamen nur in Seed-Daten, nie im Code. */
  name: string;
  language: LanguageCode;
  /** Mindestens ein Eintrag; erster = bevorzugt. */
  needs: Need[];
  verbosity: Verbosity;
  situation: Situation;
  /** ElevenLabs-Voice-ID für Sprachausgabe dieses Profils als Absender. */
  voiceId?: string;
  avatar?: string;
  /** Sprache je Lebensbereich (Arbeit inkl. Meetings / Privat). Fehlt → `language`. */
  languageByContext?: Partial<Record<LifeContext, LanguageCode>>;
  /** Medium je Situation. Fehlt für eine Situation → `needs[0]` + `verbosity`. */
  mediumBySituation?: Partial<Record<Situation, MediumPreference>>;
}
