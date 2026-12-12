import type { Intent, Profile, ReplyIntent } from "@/core/contract";

/**
 * Lokaler Fallback ohne Supabase: Daten in localStorage, Sync zwischen Tabs
 * per BroadcastChannel. Gleiche Origin = gleiche Daten; andere Geräte sehen
 * davon nichts (dafür gibt es Supabase).
 */

export type Table = "profiles" | "intents" | "replies";
export interface TableRow {
  profiles: Profile;
  intents: Intent;
  replies: ReplyIntent;
}

type Message = { [T in Table]: { table: T; row: TableRow[T] } }[Table] | { table: "*"; reset: true };
type Listener<T extends Table> = (row: TableRow[T]) => void;

const CHANNEL = "ttf-sync";
const key = (t: Table) => `ttf:${t}`;
const hasWindow = () => typeof window !== "undefined";

// ── Speicher ────────────────────────────────────────────────────────────────

export function readAll<T extends Table>(table: T): TableRow[T][] {
  if (!hasWindow()) return [];
  try {
    const raw = window.localStorage.getItem(key(table));
    return raw ? (JSON.parse(raw) as TableRow[T][]) : [];
  } catch {
    return [];
  }
}

function writeAll<T extends Table>(table: T, rows: TableRow[T][]): void {
  if (!hasWindow()) throw new Error("Lokaler Speicher nur im Browser verfügbar");
  window.localStorage.setItem(key(table), JSON.stringify(rows));
}

/** Zeile anlegen oder (gleiche `id`) ersetzen, danach an alle Tabs senden. */
export function saveRow<T extends Table>(table: T, row: TableRow[T]): TableRow[T] {
  const rows = readAll(table);
  const i = rows.findIndex((r) => r.id === row.id);
  if (i >= 0) rows[i] = row;
  else rows.push(row);
  writeAll(table, rows);
  emit({ table, row } as Message);
  return row;
}

export function findRow<T extends Table>(table: T, id: string): TableRow[T] | null {
  return readAll(table).find((r) => r.id === id) ?? null;
}

/** Lokale Daten aller Tabellen löschen (z. B. Reset auf `/stage`). */
export function resetLocal(): void {
  if (!hasWindow()) return;
  (["profiles", "intents", "replies"] as const).forEach((t) => window.localStorage.removeItem(key(t)));
  emit({ table: "*", reset: true });
}

export const newId = (): string => crypto.randomUUID();
export const now = (): string => new Date().toISOString();

// ── Sync ────────────────────────────────────────────────────────────────────

const listeners: { [T in Table]: Set<Listener<T>> } = {
  profiles: new Set(),
  intents: new Set(),
  replies: new Set(),
};
const resetListeners = new Set<() => void>();

let channel: BroadcastChannel | null = null;

function getChannel(): BroadcastChannel | null {
  if (channel || !hasWindow() || typeof BroadcastChannel === "undefined") return channel;
  channel = new BroadcastChannel(CHANNEL);
  channel.onmessage = (e: MessageEvent<Message>) => dispatch(e.data);
  return channel;
}

function dispatch(msg: Message): void {
  if (msg.table === "*") {
    resetListeners.forEach((cb) => cb());
    return;
  }
  (listeners[msg.table] as Set<Listener<typeof msg.table>>).forEach((cb) => cb(msg.row as never));
}

/** An eigene Listener (gleicher Tab) und alle anderen Tabs verteilen. */
function emit(msg: Message): void {
  dispatch(msg);
  getChannel()?.postMessage(msg);
}

export function subscribeLocal<T extends Table>(table: T, cb: Listener<T>): () => void {
  getChannel();
  listeners[table].add(cb);
  return () => {
    listeners[table].delete(cb);
  };
}

/** Wird aufgerufen, wenn irgendein Tab `resetLocal()` ausführt. */
export function onLocalReset(cb: () => void): () => void {
  getChannel();
  resetListeners.add(cb);
  return () => {
    resetListeners.delete(cb);
  };
}
