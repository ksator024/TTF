// demo-regie · Vor jedem Durchlauf den Chat zwischen Absender und Empfänger leeren (nur diese beiden, 1:1).
// Antworten gehen per `on delete cascade` mit. Gruppenchats bleiben unberührt.
import type { Intent, ReplyIntent } from "@/core/contract";
import { getSupabase, isLocalMode } from "@/core/data";

const only = (ids: string[] | undefined, id: string) => !!ids && ids.length === 1 && ids[0] === id;

/** Löscht alle 1:1-Nachrichten a→b und b→a. Gibt die Anzahl gelöschter Nachrichten zurück. */
export async function clearChat(a: string, b: string): Promise<number> {
  if (isLocalMode()) {
    const read = <T,>(k: string): T[] => {
      try {
        return JSON.parse(localStorage.getItem(k) ?? "[]") as T[];
      } catch {
        return [];
      }
    };
    const intents = read<Intent>("ttf:intents");
    const gone = new Set(
      intents.filter((i) => (i.senderId === a && only(i.recipientIds, b)) || (i.senderId === b && only(i.recipientIds, a))).map((i) => i.id),
    );
    localStorage.setItem("ttf:intents", JSON.stringify(intents.filter((i) => !gone.has(i.id))));
    localStorage.setItem("ttf:replies", JSON.stringify(read<ReplyIntent>("ttf:replies").filter((r) => !gone.has(r.intentId))));
    return gone.size;
  }
  const sb = getSupabase();
  let n = 0;
  for (const [from, to] of [
    [a, b],
    [b, a],
  ]) {
    const { data, error } = await sb
      .from("intents")
      .delete()
      .eq("sender_id", from)
      .contains("recipient_ids", [to])
      .containedBy("recipient_ids", [to])
      .select("id");
    if (error) throw new Error(error.message);
    n += data?.length ?? 0;
  }
  return n;
}
