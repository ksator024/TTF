// Onboarding-Antworten → Profil. Rein, ohne React, damit leicht prüfbar.
import type { LanguageCode, MediumPreference, Need, Situation, Verbosity } from "@/core/contract";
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
  { code: "pt", label: "Português" },
  { code: "nl", label: "Nederlands" },
  { code: "pl", label: "Polski" },
  { code: "cs", label: "Čeština" },
  { code: "sk", label: "Slovenčina" },
  { code: "sl", label: "Slovenščina" },
  { code: "hr", label: "Hrvatski" },
  { code: "bs", label: "Bosanski" },
  { code: "sr", label: "Српски" },
  { code: "hu", label: "Magyar" },
  { code: "ro", label: "Română" },
  { code: "bg", label: "Български" },
  { code: "el", label: "Ελληνικά" },
  { code: "sq", label: "Shqip" },
  { code: "mk", label: "Македонски" },
  { code: "uk", label: "Українська" },
  { code: "ru", label: "Русский" },
  { code: "lt", label: "Lietuvių" },
  { code: "lv", label: "Latviešu" },
  { code: "et", label: "Eesti" },
  { code: "fi", label: "Suomi" },
  { code: "sv", label: "Svenska" },
  { code: "no", label: "Norsk" },
  { code: "da", label: "Dansk" },
  { code: "is", label: "Íslenska" },
  { code: "ga", label: "Gaeilge" },
  { code: "ca", label: "Català" },
  { code: "ar", label: "العربية" },
  { code: "he", label: "עברית" },
  { code: "fa", label: "فارسی" },
  { code: "ku", label: "Kurdî" },
  { code: "ur", label: "اردو" },
  { code: "hi", label: "हिन्दी" },
  { code: "bn", label: "বাংলা" },
  { code: "pa", label: "ਪੰਜਾਬੀ" },
  { code: "ta", label: "தமிழ்" },
  { code: "zh", label: "中文" },
  { code: "ja", label: "日本語" },
  { code: "ko", label: "한국어" },
  { code: "vi", label: "Tiếng Việt" },
  { code: "th", label: "ไทย" },
  { code: "id", label: "Bahasa Indonesia" },
  { code: "ms", label: "Bahasa Melayu" },
  { code: "tl", label: "Tagalog" },
  { code: "sw", label: "Kiswahili" },
  { code: "am", label: "አማርኛ" },
  { code: "so", label: "Soomaali" },
  { code: "ti", label: "ትግርኛ" },
  { code: "yo", label: "Yorùbá" },
  { code: "ha", label: "Hausa" },
];

/** Wie eine Nachricht ankommen soll. */
export type MediumChoice = "oneliner" | "voice" | "detailed" | "icons";
export type QuizIcon = "car" | "meeting" | "desk" | "oneliner" | "voice" | "detailed" | "icons";

export const MEDIUM_CHOICES: { id: MediumChoice; label: string; icon: QuizIcon; need: Need }[] = [
  { id: "oneliner", label: "Eine Zeile mit Ja/Nein-Knöpfen", icon: "oneliner", need: "text" },
  { id: "voice", label: "Als Sprachnachricht", icon: "voice", need: "audio" },
  { id: "detailed", label: "Ausführlich als Text", icon: "detailed", need: "text" },
  { id: "icons", label: "Als Karte mit Icons", icon: "icons", need: "visual" },
];

/** Quiz-Antwort → Medium im Profil (#95). */
export const MEDIUM_PREFERENCE: Record<MediumChoice, MediumPreference> = {
  oneliner: { need: "text", verbosity: "short" },
  voice: { need: "audio", verbosity: "short" },
  detailed: { need: "text", verbosity: "long" },
  icons: { need: "visual", verbosity: "short" },
};

export const QUIZ: { situation: Situation; icon: QuizIcon; scene: string }[] = [
  { situation: "driving", icon: "car", scene: "Du sitzt im Auto. Dein Team fragt, ob Donnerstag 10 Uhr passt." },
  { situation: "meeting", icon: "meeting", scene: "Du bist mitten in einem Meeting. Dieselbe Frage kommt rein." },
  { situation: "default", icon: "desk", scene: "Du sitzt entspannt am Schreibtisch. Wieder dieselbe Frage." },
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
 * Alles abfragen und ins Profil schreiben. Barrieren gehen vor, dann Schreibtisch-Antwort,
 * dann der Rest. Sprache je Lebensbereich und Medium je Situation landen seit #95 in
 * `languageByContext` / `mediumBySituation` (Migration 0002).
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

  const mediumBySituation: Partial<Record<Situation, MediumPreference>> = {};
  for (const s of order) {
    const c = a.quiz[s];
    if (c) mediumBySituation[s] = MEDIUM_PREFERENCE[c];
  }

  return {
    name: a.name.trim(),
    language: a.language,
    needs: filtered.length ? filtered : ["text"],
    verbosity,
    situation: "default",
    languageByContext: { ...a.languageByContext },
    ...(Object.keys(mediumBySituation).length ? { mediumBySituation } : {}),
    ...(a.voiceId ? { voiceId: a.voiceId } : {}),
  };
}

/** Gerätesprache als Startwert, nur wenn wir sie anbieten. */
export function deviceLanguage(): LanguageCode {
  const nav = typeof navigator === "undefined" ? "de" : (navigator.language || "de").slice(0, 2).toLowerCase();
  return LANGUAGES.some((l) => l.code === nav) ? nav : "de";
}

/** Ohne die Kontext-Felder – Rückfall, falls Migration 0002 noch nicht eingespielt ist. */
export function withoutContextFields(p: NewProfile): NewProfile {
  const rest = { ...p };
  delete rest.languageByContext;
  delete rest.mediumBySituation;
  return rest;
}
