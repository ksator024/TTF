import type { Emotion, IntentId, IsoDateTime, Original, ProfileId, ReplyId } from "./common";

/**
 * Antwort als Absicht:
 * - yes / no: Zusage / Absage
 * - choice:   Option gewählt (`optionId`)
 * - counter:  Absage mit Gegenvorschlag (`counterProposal`)
 * - info:     sonstige Rückmeldung ohne klare Entscheidung
 */
export type ReplyAnswer = "yes" | "no" | "choice" | "counter" | "info";

export interface ReplyIntent {
  id: ReplyId;
  intentId: IntentId;
  fromId: ProfileId;
  answer: ReplyAnswer;
  /** Bei `answer: "choice"`: id aus `Intent.options`. */
  optionId?: string;
  /** Bei `answer: "counter"`, z. B. "Freitag". */
  counterProposal?: string;
  /** Kurzfassung in Sprache des Absenders des Intents, z. B. "schlägt Fr vor". */
  summary?: string;
  emotion?: Emotion;
  original: Original;
  createdAt: IsoDateTime;
}
