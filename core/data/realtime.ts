import type { Intent, IntentId, Profile, ProfileId, ReplyIntent } from "@/core/contract";
import { getSupabase } from "./client";
import { subscribeLocal, type Table, type TableRow } from "./local";
import { getDataMode, type DataMode } from "./mode";
import {
  intentFromRow,
  profileFromRow,
  replyFromRow,
  type IntentRow,
  type ProfileRow,
  type ReplyRow,
} from "./rows";

/** Abmelden-Funktion, z. B. als Cleanup in `useEffect` zurückgeben. */
export type Unsubscribe = () => void;

/**
 * Ein Channel-Interface für Live-Updates, egal ob Supabase oder lokal.
 * Liefert neue und geänderte Zeilen (keine Löschungen).
 */
export interface SyncChannel {
  readonly mode: DataMode;
  subscribe<T extends Table>(table: T, cb: (row: TableRow[T]) => void): Unsubscribe;
}

const fromRow: { [T in Table]: (r: never) => TableRow[T] } = {
  profiles: (r: ProfileRow) => profileFromRow(r),
  intents: (r: IntentRow) => intentFromRow(r),
  replies: (r: ReplyRow) => replyFromRow(r),
};

/** Supabase Realtime (postgres_changes). */
export const supabaseChannel: SyncChannel = {
  mode: "supabase",
  subscribe(table, cb) {
    const sb = getSupabase();
    const ch = sb
      .channel(`${table}-${crypto.randomUUID()}`)
      .on("postgres_changes", { event: "*", schema: "public", table }, (payload) => {
        if (payload.eventType !== "DELETE") cb(fromRow[table](payload.new as never));
      })
      .subscribe();
    return () => {
      void sb.removeChannel(ch);
    };
  },
};

/** localStorage + BroadcastChannel (Tabs im selben Browser, ohne Netz). */
export const localChannel: SyncChannel = {
  mode: "local",
  subscribe: (table, cb) => subscribeLocal(table, cb),
};

export const getSyncChannel = (): SyncChannel =>
  getDataMode() === "local" ? localChannel : supabaseChannel;

/** Neue Intents (alle, z. B. für `/stage`). */
export const onIntent = (cb: (i: Intent) => void): Unsubscribe => getSyncChannel().subscribe("intents", cb);

/** Neue Intents, die an ein Profil gehen. */
export const onIntentFor = (recipientId: ProfileId, cb: (i: Intent) => void): Unsubscribe =>
  onIntent((i) => {
    if (i.recipientIds.includes(recipientId)) cb(i);
  });

/** Neue Antworten – optional nur zu einem Intent. */
export const onReply = (cb: (r: ReplyIntent) => void, intentId?: IntentId): Unsubscribe =>
  getSyncChannel().subscribe("replies", (r) => {
    if (!intentId || r.intentId === intentId) cb(r);
  });

/** Profil-Änderungen (z. B. Situation umgeschaltet) – optional nur ein Profil. */
export const onProfile = (cb: (p: Profile) => void, profileId?: ProfileId): Unsubscribe =>
  getSyncChannel().subscribe("profiles", (p) => {
    if (!profileId || p.id === profileId) cb(p);
  });
