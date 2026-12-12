import type { Medium, Original } from "./common";
import type { Intent } from "./intent";
import type { Profile, Situation } from "./profile";
import type { Rendering } from "./rendering";
import type { ReplyAnswer } from "./reply";

/**
 * Rohergebnis eines Eingabe-Adapters. Daraus macht intent-extract ein Intent
 * bzw. reply-intent ein ReplyIntent.
 * Gesten/Buttons können die Antwort direkt mitliefern (`answer`).
 */
export interface InputResult {
  original: Original;
  answer?: ReplyAnswer;
}

/** Medium → Original (+ ggf. Antwort). Lebt in `features/<name>/`. */
export interface InputAdapter {
  /** Eindeutig, = Feature-Name, z. B. "input-speech". */
  id: string;
  medium: Medium;
  /** Für Absender-Eingabe ("intent"), Antworten ("reply") oder beides. */
  usage: ReadonlyArray<"intent" | "reply">;
  /** Läuft im aktuellen Browser? (Mikro, Kamera …) */
  isSupported(): boolean;
  /** Startet die Erfassung; endet mit dem Ergebnis oder wirft bei Abbruch. */
  capture(signal?: AbortSignal): Promise<InputResult>;
}

/** Kontext für Auswahl und Darstellung eines Outputs. */
export interface OutputContext {
  intent: Intent;
  profile: Profile;
  situation: Situation;
}

/** Intent + Profil → Darstellung. Lebt in `features/<name>/`. */
export interface OutputAdapter {
  /** Eindeutig, = Feature-Name, z. B. "output-chat". */
  id: string;
  medium: Medium;
  /**
   * Eignung für Profil + Situation: 0 = ungeeignet, höher = besser.
   * Registry nimmt den Adapter mit dem höchsten Wert.
   */
  score(ctx: Omit<OutputContext, "intent">): number;
  /** Erstellt das Rendering (z. B. via render-message). */
  render(ctx: OutputContext): Promise<Rendering>;
}
