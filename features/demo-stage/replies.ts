// demo-stage · Antworten kurz beschriften (Kachel) und zusammenfassen (Absender-Kachel).
import type { Intent, Profile, ReplyIntent } from "@/core/contract";
import type { IconName } from "@/design/ui";

/** Neueste Antwort pro Person zu einem Intent. */
export function latestByPerson(replies: ReplyIntent[], intentId: string): Map<string, ReplyIntent> {
  const out = new Map<string, ReplyIntent>();
  for (const r of replies) {
    if (r.intentId !== intentId) continue;
    const prev = out.get(r.fromId);
    if (!prev || r.createdAt >= prev.createdAt) out.set(r.fromId, r);
  }
  return out;
}

export function replyLabel(r: ReplyIntent, intent: Intent): { icon: IconName; text: string; tone: "accent" | "urgent" | "neutral" } {
  switch (r.answer) {
    case "yes":
      return { icon: "check", text: "Zusage", tone: "accent" };
    case "no":
      return { icon: "x", text: "Absage", tone: "urgent" };
    case "counter":
      return {
        icon: "clock",
        text: r.counterProposal ? `Gegenvorschlag: ${r.counterProposal}` : "Gegenvorschlag",
        tone: "urgent",
      };
    case "choice": {
      const opt = intent.options?.find((o) => o.id === r.optionId);
      return { icon: "tap", text: opt ? `Wählt ${opt.label}` : "Hat gewählt", tone: "accent" };
    }
    default:
      return { icon: "text", text: r.summary || "Rückmeldung", tone: "neutral" };
  }
}

/** „2/3 zugesagt · David schlägt Fr vor“ – für die Absender-Kachel. */
export function headline(intent: Intent, latest: Map<string, ReplyIntent>, people: Profile[]): string {
  const ids = [...new Set(intent.recipientIds)];
  const total = ids.length;
  const rs = ids.map((id) => latest.get(id)).filter((r): r is ReplyIntent => !!r);
  if (intent.kind === "info") return rs.length ? `${rs.length} Rückmeldung${rs.length === 1 ? "" : "en"}` : "Info verschickt";
  const parts: string[] = [];
  if (intent.kind === "choice") parts.push(`${rs.filter((r) => r.answer === "choice").length}/${total} abgestimmt`);
  else parts.push(`${rs.filter((r) => r.answer === "yes").length}/${total} zugesagt`);
  const no = rs.filter((r) => r.answer === "no").length;
  if (no) parts.push(`${no} Absage${no > 1 ? "n" : ""}`);
  for (const r of rs) {
    if (r.answer !== "counter") continue;
    const name = people.find((p) => p.id === r.fromId)?.name ?? "Jemand";
    parts.push(r.counterProposal ? `${name} schlägt ${r.counterProposal} vor` : `${name} hat einen Gegenvorschlag`);
  }
  const open = total - rs.length;
  if (open > 0) parts.push(`${open} offen`);
  return parts.join(" · ");
}
