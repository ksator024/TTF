import type { LanguageCode } from "@/core/contract";

/** Antwort von POST /api/f/original-view. */
export interface Translation {
  /** Übersetzter Text oder null, wenn keine Übersetzung nötig bzw. möglich ist. */
  translation: string | null;
  /** Zielsprache. */
  language: LanguageCode;
  /** true = Original ist schon in der Zielsprache. */
  sameLanguage: boolean;
  /** true = Übersetzung ist ausgefallen, nur das Original ist verfügbar. */
  isFallback?: boolean;
}

/** Basissprache, z. B. "de-AT" → "de". */
export function baseLanguage(code: LanguageCode): string {
  return code.split("-")[0].toLowerCase();
}

/** Beschriftung der Ansicht: Englisch für en-Profile, sonst Deutsch. */
export function labels(profileLanguage: LanguageCode) {
  return baseLanguage(profileLanguage) === "en" ? EN : DE;
}

const DE = {
  ui: "de",
  open: "Original",
  close: "Original schließen",
  heading: "Original",
  translation: "Übersetzung",
  translating: "Wird übersetzt …",
  noTranslation: "Übersetzung gerade nicht verfügbar – nur Original.",
  same: "Original ist schon in deiner Sprache.",
  audio: "Original-Audio",
  noAudio: "Kein Audio – Original wurde getippt.",
  medium: { text: "getippt", speech: "gesprochen", gesture: "Geste", button: "Button", visual: "visuell" },
  tone: "Ton",
  retry: "Erneut versuchen",
} as const;

const EN = {
  ui: "en",
  open: "Original",
  close: "Close original",
  heading: "Original",
  translation: "Translation",
  translating: "Translating …",
  noTranslation: "Translation unavailable right now – original only.",
  same: "Original is already in your language.",
  audio: "Original audio",
  noAudio: "No audio – original was typed.",
  medium: { text: "typed", speech: "spoken", gesture: "gesture", button: "button", visual: "visual" },
  tone: "Tone",
  retry: "Try again",
} as const;

export type Labels = typeof DE | typeof EN;
