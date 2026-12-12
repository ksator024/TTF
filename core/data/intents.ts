import type { Intent, IntentId, ProfileId } from "@/core/contract";
import { getSupabase, unwrap } from "./client";
import { findRow, newId, now, readAll, saveRow } from "./local";
import { isLocalMode } from "./mode";
import { intentFromRow, intentToRow, type IntentRow } from "./rows";

/** Neues Intent; `id`/`createdAt` setzt die DB, falls nicht angegeben. */
export type NewIntent = Omit<Intent, "id" | "createdAt"> & Partial<Pick<Intent, "id" | "createdAt">>;

export async function createIntent(i: NewIntent): Promise<Intent> {
  if (isLocalMode()) return saveRow("intents", { ...i, id: i.id ?? newId(), createdAt: i.createdAt ?? now() });
  const row = unwrap(
    await getSupabase().from("intents").insert(intentToRow(i)).select().single<IntentRow>(),
    "Intent anlegen",
  );
  return intentFromRow(row);
}

export async function getIntent(id: IntentId): Promise<Intent | null> {
  if (isLocalMode()) return findRow("intents", id);
  const res = await getSupabase().from("intents").select().eq("id", id).maybeSingle<IntentRow>();
  if (res.error) throw new Error(`Intent lesen: ${res.error.message}`);
  return res.data ? intentFromRow(res.data) : null;
}

/** Alle Intents (neueste zuerst), z. B. für `/stage`. */
export async function listIntents(limit = 50): Promise<Intent[]> {
  if (isLocalMode()) return localNewest(() => true, limit);
  const rows = unwrap(
    await getSupabase()
      .from("intents")
      .select()
      .order("created_at", { ascending: false })
      .limit(limit)
      .returns<IntentRow[]>(),
    "Intents lesen",
  );
  return rows.map(intentFromRow);
}

/** Intents, die ein Profil empfangen hat (neueste zuerst). */
export async function listIntentsFor(recipientId: ProfileId, limit = 50): Promise<Intent[]> {
  if (isLocalMode()) return localNewest((i) => i.recipientIds.includes(recipientId), limit);
  const rows = unwrap(
    await getSupabase()
      .from("intents")
      .select()
      .contains("recipient_ids", [recipientId])
      .order("created_at", { ascending: false })
      .limit(limit)
      .returns<IntentRow[]>(),
    "Intents lesen",
  );
  return rows.map(intentFromRow);
}

/** Intents, die ein Profil gesendet hat (neueste zuerst). */
export async function listIntentsFrom(senderId: ProfileId, limit = 50): Promise<Intent[]> {
  if (isLocalMode()) return localNewest((i) => i.senderId === senderId, limit);
  const rows = unwrap(
    await getSupabase()
      .from("intents")
      .select()
      .eq("sender_id", senderId)
      .order("created_at", { ascending: false })
      .limit(limit)
      .returns<IntentRow[]>(),
    "Intents lesen",
  );
  return rows.map(intentFromRow);
}

function localNewest(match: (i: Intent) => boolean, limit: number): Intent[] {
  return readAll("intents")
    .filter(match)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit);
}
