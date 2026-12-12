import type { LanguageCode, ProfileId } from "./common";

/** Aktuelle Situation – manuell gesetzt wie ein Status. */
export type Situation = "default" | "meeting" | "driving" | "busy";

/** Bevorzugte Wahrnehmung, z. B. "visual" für gehörlose Profile. */
export type Need = "text" | "audio" | "visual";

/** Bevorzugter Detailgrad. */
export type Verbosity = "short" | "long";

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
}
