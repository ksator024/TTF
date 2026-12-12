import type { Emotion, IntentId, LanguageCode, Medium, ProfileId } from "./common";
import type { ReplyAnswer } from "./reply";

/** Aktion, die der Empfänger direkt auslösen kann (z. B. [Ja] [Nein]). */
export interface RenderAction {
  id: string;
  label: string;
  /** Antwort, die beim Klick als ReplyIntent gesendet wird. */
  answer: ReplyAnswer;
  /** Bei `answer: "choice"`. */
  optionId?: string;
}

/** Ergebnis von render-message: wie ein Intent bei genau einem Profil erscheint. */
export interface Rendering {
  intentId: IntentId;
  profileId: ProfileId;
  /** Text in Profilsprache (bei speech: der vorzulesende Text). */
  text: string;
  language: LanguageCode;
  length: "short" | "long";
  medium: Medium;
  /** Id des OutputAdapters, der das Rendering anzeigt, z. B. "output-chat". */
  adapterId: string;
  actions: RenderAction[];
  /** Ton für Ausgabe (z. B. TTS), aus Intent.emotion abgeleitet. */
  tone: Emotion;
}
