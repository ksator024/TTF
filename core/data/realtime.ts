import type { Intent, IntentId, Profile, ReplyIntent } from "@/core/contract";
import { getSupabase } from "./client";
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

function listen<Row extends Record<string, unknown>>(
  channel: string,
  table: string,
  filter: string | undefined,
  onRow: (row: Row) => void,
): Unsubscribe {
  const sb = getSupabase();
  const ch = sb
    .channel(`${channel}-${crypto.randomUUID()}`)
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table, ...(filter ? { filter } : {}) },
      (payload) => {
        if (payload.eventType !== "DELETE") onRow(payload.new as Row);
      },
    )
    .subscribe();
  return () => {
    void sb.removeChannel(ch);
  };
}

/** Neue Intents (alle; Empfänger-Filter clientseitig, da Array-Filter in Realtime fehlt). */
export const onIntent = (cb: (i: Intent) => void): Unsubscribe =>
  listen<IntentRow & Record<string, unknown>>("intents", "intents", undefined, (r) => cb(intentFromRow(r)));

/** Neue Antworten – optional nur zu einem Intent. */
export const onReply = (cb: (r: ReplyIntent) => void, intentId?: IntentId): Unsubscribe =>
  listen<ReplyRow & Record<string, unknown>>(
    "replies",
    "replies",
    intentId ? `intent_id=eq.${intentId}` : undefined,
    (r) => cb(replyFromRow(r)),
  );

/** Profil-Änderungen (z. B. Situation umgeschaltet). */
export const onProfile = (cb: (p: Profile) => void): Unsubscribe =>
  listen<ProfileRow & Record<string, unknown>>("profiles", "profiles", undefined, (r) => cb(profileFromRow(r)));
