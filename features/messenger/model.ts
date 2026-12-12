// messenger · Unterhaltungen aus Intents ableiten. Keine eigene Tabelle: eine Unterhaltung = Menge der Beteiligten.
import type { Intent, Profile, ReplyIntent, Situation } from "@/core/contract";
import { SEED_GROUPS } from "./seed";

export const convKey = (ids: string[]) => [...new Set(ids)].sort().join(",");
export const intentKey = (i: Pick<Intent, "senderId" | "recipientIds">) => convKey([i.senderId, ...i.recipientIds]);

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
      const ms = key.split(",");
      map.set(key, { key, members: ms, name: convName(ms, me, people), isGroup: ms.length > 2 });
    }
    return map.get(key)!;
  };
  for (const g of SEED_GROUPS) if (g.members.includes(me)) add(g.members);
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
  default: { label: "Am Schreibtisch", hint: "Nachrichten kommen ganz normal" },
  meeting: { label: "Im Meeting", hint: "Neues kommt als eine Zeile" },
  driving: { label: "Unterwegs", hint: "Neues kommt als Sprachnachricht" },
  busy: { label: "Wenig Zeit", hint: "Nur das Wichtigste, kurz" },
};

/** Antwort als kurzer Chat-Text, z. B. „Ja“ oder „Schlägt Freitag vor“. */
export function replyText(r: ReplyIntent, intent?: Intent): string {
  if (r.answer === "choice") {
    const label = intent?.options?.find((o) => o.id === r.optionId)?.label;
    if (label) return label;
  }
  if (r.answer === "counter" && r.counterProposal) return `Lieber ${r.counterProposal}?`;
  if (r.original?.text?.trim()) return r.original.text.trim();
  if (r.answer === "yes") return "Ja";
  if (r.answer === "no") return "Nein";
  return r.summary ?? "Antwort";
}
