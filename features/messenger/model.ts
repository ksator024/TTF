// messenger · Unterhaltungen aus Intents ableiten. Keine eigene Tabelle: eine Unterhaltung = Menge der Beteiligten.
import type { Intent, Profile, ReplyIntent, Situation } from "@/core/contract";
import { SEED_GROUPS } from "./seed";

/** Jury-Profile (Schnellstart auf der Startseite) haben die ID `j-…` und teilen sich einen Chat. */
export const isJury = (id: string) => id.startsWith("j-");
export const JURY_KEY = "jury";

const rawKey = (ids: string[]) => [...new Set(ids)].sort().join(",");
/** Schlüssel einer Unterhaltung. Alles nur unter Jury-Profilen landet im gemeinsamen Jury-Chat, egal wer wann dazukam. */
export const convKey = (ids: string[]) => {
  const k = rawKey(ids);
  return k && k.split(",").every(isJury) ? JURY_KEY : k;
};
export const intentKey = (i: Pick<Intent, "senderId" | "recipientIds">) => convKey([i.senderId, ...i.recipientIds]);
const juryMembers = (people: Map<string, Profile>, me: string) => [...new Set([me, ...[...people.keys()].filter(isJury)])].sort();

export type Conversation = {
  key: string;
  members: string[];
  name: string;
  isGroup: boolean;
  last?: Intent;
  lastAt?: string;
};

export function convName(members: string[], me: string, people: Map<string, Profile>): string {
  const key = convKey(members);
  if (key === JURY_KEY) return "Jury";
  const group = SEED_GROUPS.find((g) => convKey(g.members) === key);
  if (group) return group.name;
  const others = members.filter((m) => m !== me).map((m) => people.get(m)?.name ?? "Unbekannt");
  return others.length === 1 ? others[0] : others.map((n) => n.split(" ")[0]).join(", ");
}

export function conversations(intents: Intent[], replies: ReplyIntent[], me: string, people: Map<string, Profile>): Conversation[] {
  const map = new Map<string, Conversation>();
  const add = (members: string[]) => {
    const key = convKey(members);
    if (!map.has(key)) {
      const ms = key === JURY_KEY ? juryMembers(people, me) : key.split(",");
      map.set(key, { key, members: ms, name: convName(ms, me, people), isGroup: key === JURY_KEY || ms.length > 2 });
    }
    return map.get(key)!;
  };
  for (const g of SEED_GROUPS) if (g.members.includes(me)) add(g.members);
  if (isJury(me)) add([me]);
  const byId = new Map(intents.map((i) => [i.id, i]));
  for (const i of intents) {
    const c = add([i.senderId, ...i.recipientIds]);
    if (!c.lastAt || i.createdAt > c.lastAt) Object.assign(c, { last: i, lastAt: i.createdAt });
  }
  for (const r of replies) {
    const i = byId.get(r.intentId);
    if (!i) continue;
    const c = add([i.senderId, ...i.recipientIds]);
    if (!c.lastAt || r.createdAt > c.lastAt) c.lastAt = r.createdAt;
  }
  return [...map.values()].sort((a, b) => (b.lastAt ?? "").localeCompare(a.lastAt ?? ""));
}

export const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "?";

export const firstName = (name?: string) => (name ?? "Unbekannt").split(" ")[0];

export function time(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  if (d.toDateString() === today.toDateString()) {
    return d.toLocaleTimeString("de-AT", { hour: "2-digit", minute: "2-digit" });
  }
  const y = new Date(today);
  y.setDate(today.getDate() - 1);
  if (d.toDateString() === y.toDateString()) return "Gestern";
  return d.toLocaleDateString("de-AT", { day: "2-digit", month: "2-digit" });
}

export const SITUATION_TEXT: Record<Situation, { label: string; hint: string }> = {
  default: { label: "Normal", hint: "Ausgabe: selbst gewählt · Antwort: Tippen" },
  meeting: { label: "Meeting", hint: "Ausgabe: Einzeiler · Antwort: Ja/Nein-Tipp" },
  driving: { label: "Auto", hint: "Ausgabe: Audio · Antwort: Sprache" },
  busy: { label: "Sport", hint: "Ausgabe: Karte · Antwort: Geste" },
};

/**
 * Moduswechsel sichtbar machen: was erkannt wurde, woran, und was daraus folgt.
 * In der Demo wird die Situation von Hand gesetzt; `source` ist das Signal,
 * das die echte App dafür nutzen würde (als Demo-Signal gekennzeichnet).
 */
export const MODE: Record<Situation, { activity: string; source: string; output: string; input: string }> = {
  default: { activity: "Normal", source: "Laptop aktiv, kein Termin", output: "Text", input: "Tippen" },
  meeting: { activity: "Meeting", source: "Kalender: Termin läuft", output: "Einzeiler", input: "Ja/Nein-Tipp" },
  driving: { activity: "Auto", source: "Bewegungssensor: Fahrt erkannt", output: "Audio", input: "Sprache" },
  busy: { activity: "Sport", source: "Uhr: Puls und Bewegung", output: "Karte", input: "Geste" },
};

const OUTPUT_BY_NEED: Record<string, string> = { text: "Text", audio: "Audio", visual: "Karte" };

/** Modus · Ausgabe · Antwort für die Anzeige. In „Normal“ gilt das selbst gewählte Medium (needs[0] bzw. `send`). */
export function modeInfo(situation: Situation, needs?: readonly string[], send?: "text" | "speech") {
  const m = MODE[situation];
  const output = situation === "default" ? (OUTPUT_BY_NEED[needs?.[0] ?? ""] ?? m.output) : m.output;
  const input = situation === "default" && send === "speech" ? "Sprache" : m.input;
  return { mode: m.activity, output, input, source: m.source };
}

const baseLang = (l?: string) => (l ?? "").split("-")[0].toLowerCase();

const YES_NO: Record<string, [string, string]> = {
  de: ["Ja", "Nein"],
  en: ["Yes", "No"],
  ja: ["はい", "いいえ"],
  fr: ["Oui", "Non"],
  es: ["Sí", "No"],
  it: ["Sì", "No"],
  pt: ["Sim", "Não"],
  nl: ["Ja", "Nee"],
  pl: ["Tak", "Nie"],
  tr: ["Evet", "Hayır"],
  ru: ["Да", "Нет"],
  uk: ["Так", "Ні"],
  ar: ["نعم", "لا"],
  zh: ["是", "否"],
  ko: ["네", "아니요"],
};

/** Ja/Nein-Buttons immer in der Sprache des Betrachters (auch wenn die Darstellung aufs Original zurückfiel). */
export function localizeActions<T extends { answer: string; label: string }>(actions: T[], viewerLanguage?: string): T[] {
  const [yes, no] = YES_NO[baseLang(viewerLanguage)] ?? YES_NO.de;
  return actions.map((a) => (a.answer === "yes" ? { ...a, label: yes } : a.answer === "no" ? { ...a, label: no } : a));
}

/** Antwort als kurzer Chat-Text in der Sprache des aktuellen Betrachters (z. B. „Ja“ / „はい“ / „Yes“). */
export function replyText(r: ReplyIntent, intent?: Intent, viewerLanguage?: string): string {
  const viewer = baseLang(viewerLanguage ?? intent?.language) || "de";
  const origLang = baseLang(r.original?.language);
  const intentLang = baseLang(intent?.language);
  const origText = r.original?.text?.trim();
  const summary = r.summary?.trim();

  if (r.answer === "choice") {
    if (origText && origLang && origLang === viewer && intentLang && viewer !== intentLang) return origText;
    const label = intent?.options?.find((o) => o.id === r.optionId)?.label;
    if (label) return label;
  }
  if (r.answer === "counter" && r.counterProposal?.trim()) {
    if (origText && origLang && origLang === viewer && intentLang && viewer !== intentLang) return origText;
    return viewer === "de" ? `Lieber ${r.counterProposal.trim()}?` : r.counterProposal.trim();
  }
  if (r.answer === "yes" || r.answer === "no") {
    const [yes, no] = YES_NO[viewer] ?? YES_NO.de;
    if (r.original?.medium === "button" || r.original?.medium === "gesture" || !summary) {
      return r.answer === "yes" ? yes : no;
    }
    if (origText && origLang && origLang === viewer && intentLang && viewer !== intentLang) return origText;
    if (!intentLang || viewer === intentLang) return summary;
    return r.answer === "yes" ? yes : no;
  }
  if (origText && origLang && origLang === viewer && intentLang && viewer !== intentLang) return origText;
  if (summary) return summary;
  if (origText) return origText;
  return viewer === "en" ? "Reply" : viewer === "ja" ? "返信" : "Antwort";
}
