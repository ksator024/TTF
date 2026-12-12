// Onboarding-Antworten → Profil. Rein, ohne React, damit leicht prüfbar.
import type { LanguageCode, Need, Situation, Verbosity } from "@/core/contract";
import type { NewProfile } from "@/core/data";

export type Barrier = "hard_of_hearing" | "deaf" | "mute" | "blind";

export const BARRIERS: { id: Barrier; label: string; hint: string }[] = [
  { id: "hard_of_hearing", label: "Schwerhörig", hint: "Ich höre schlecht" },
  { id: "deaf", label: "Gehörlos / taub", hint: "Ich höre nichts" },
  { id: "mute", label: "Ich spreche nicht", hint: "z. B. taubstumm" },
  { id: "blind", label: "Blind / sehbehindert", hint: "Ich sehe schlecht oder nichts" },
];

export const LANGUAGES: { code: LanguageCode; label: string }[] = [
  { code: "de", label: "Deutsch" },
  { code: "en", label: "English" },
  { code: "tr", label: "Türkçe" },
  { code: "fr", label: "Français" },
  { code: "es", label: "Español" },
  { code: "it", label: "Italiano" },
  { code: "hr", label: "Hrvatski" },
  { code: "ar", label: "العربية" },
  { code: "uk", label: "Українська" },
];

/** Wie eine Nachricht ankommen soll. */
export type MediumChoice = "oneliner" | "voice" | "detailed" | "icons";

export const MEDIUM_CHOICES: { id: MediumChoice; label: string; icon: string; need: Need }[] = [
  { id: "oneliner", label: "Eine Zeile mit Ja/Nein-Knöpfen", icon: "⚡", need: "text" },
  { id: "voice", label: "Als Sprachnachricht", icon: "🔊", need: "audio" },
  { id: "detailed", label: "Ausführlich als Text", icon: "💬", need: "text" },
  { id: "icons", label: "Als Karte mit Icons", icon: "🖼️", need: "visual" },
];

export const QUIZ: { situation: Situation; icon: string; scene: string }[] = [
  { situation: "driving", icon: "🚗", scene: "Du sitzt im Auto. Dein Team fragt, ob Donnerstag 10 Uhr passt." },
  { situation: "meeting", icon: "👥", scene: "Du bist mitten in einem Meeting. Dieselbe Frage kommt rein." },
  { situation: "default", icon: "🖥️", scene: "Du sitzt entspannt am Schreibtisch. Wieder dieselbe Frage." },
];

export interface Answers {
  name: string;
  barriers: Barrier[];
  language: LanguageCode;
  /** Sprache für Arbeit (inkl. Meetings) bzw. Privat. */
  languageByContext: { work: LanguageCode; private: LanguageCode };
  /** Nachrichten in einer Sprache, die ich verstehe, im Original lassen. */
  keepUnderstood: boolean;
  quiz: Partial<Record<Situation, MediumChoice>>;
  voiceId?: string;
}

/** Was eine Barriere ausschließt – solche Antworten bietet das Quiz nicht an. */
export function blockedChoices(barriers: Barrier[]): MediumChoice[] {
  const blocked = new Set<MediumChoice>();
  if (barriers.includes("deaf")) blocked.add("voice");
  if (barriers.includes("blind")) blocked.add("icons");
  return [...blocked];
}

/** Stimmenprofil sinnvoll? Nicht, wenn die Person nicht spricht. */
export const wantsVoiceStep = (barriers: Barrier[]) => !barriers.includes("mute");

/**
 * Variante A (mit Baran abgestimmt): alles abfragen, aber nur in die vorhandenen
 * Profil-Felder schreiben. Barrieren gehen vor, dann Schreibtisch-Antwort, dann der Rest.
 */
export function toProfile(a: Answers): NewProfile {
  const needs: Need[] = [];
  const add = (n: Need) => {
    if (!needs.includes(n)) needs.push(n);
  };

  if (a.barriers.includes("deaf")) add("visual");
  if (a.barriers.includes("blind")) add("audio");
  if (a.barriers.includes("hard_of_hearing")) add("text");

  const order: Situation[] = ["default", "meeting", "driving", "busy"];
  for (const s of order) {
    const c = a.quiz[s];
    const need = MEDIUM_CHOICES.find((m) => m.id === c)?.need;
    if (need) add(need);
  }
  if (!needs.length) add("text");

  // Barrieren schließen Medien aus, auch wenn das Quiz sie gewählt hätte.
  const filtered = needs.filter(
    (n) => !(a.barriers.includes("deaf") && n === "audio") && !(a.barriers.includes("blind") && n === "visual"),
  );

  const verbosity: Verbosity = a.quiz.default === "detailed" ? "long" : "short";

  return {
    name: a.name.trim(),
    language: a.language,
    needs: filtered.length ? filtered : ["text"],
    verbosity,
    situation: "default",
    ...(a.voiceId ? { voiceId: a.voiceId } : {}),
  };
}

/** Gerätesprache als Startwert, nur wenn wir sie anbieten. */
export function deviceLanguage(): LanguageCode {
  const nav = typeof navigator === "undefined" ? "de" : (navigator.language || "de").slice(0, 2).toLowerCase();
  return LANGUAGES.some((l) => l.code === nav) ? nav : "de";
}
