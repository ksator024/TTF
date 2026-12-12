import type { IntentId, ReplyId, ReplyIntent } from "@/core/contract";
import { getSupabase, unwrap } from "./client";
import { findRow, newId, now, readAll, saveRow } from "./local";
import { isLocalMode } from "./mode";
import { replyFromRow, replyToRow, type ReplyRow } from "./rows";

/** Neue Antwort; `id`/`createdAt` setzt die DB, falls nicht angegeben. */
export type NewReply = Omit<ReplyIntent, "id" | "createdAt"> & Partial<Pick<ReplyIntent, "id" | "createdAt">>;

export async function createReply(r: NewReply): Promise<ReplyIntent> {
  if (isLocalMode()) return saveRow("replies", { ...r, id: r.id ?? newId(), createdAt: r.createdAt ?? now() });
  const row = unwrap(
    await getSupabase().from("replies").insert(replyToRow(r)).select().single<ReplyRow>(),
    "Antwort anlegen",
  );
  return replyFromRow(row);
}

export async function getReply(id: ReplyId): Promise<ReplyIntent | null> {
  if (isLocalMode()) return findRow("replies", id);
  const res = await getSupabase().from("replies").select().eq("id", id).maybeSingle<ReplyRow>();
  if (res.error) throw new Error(`Antwort lesen: ${res.error.message}`);
  return res.data ? replyFromRow(res.data) : null;
}

/** Alle Antworten auf ein Intent (älteste zuerst). */
export async function listReplies(intentId: IntentId): Promise<ReplyIntent[]> {
  if (isLocalMode()) {
    return readAll("replies")
      .filter((r) => r.intentId === intentId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }
  const rows = unwrap(
    await getSupabase()
      .from("replies")
      .select()
      .eq("intent_id", intentId)
      .order("created_at")
      .returns<ReplyRow[]>(),
    "Antworten lesen",
  );
  return rows.map(replyFromRow);
}
