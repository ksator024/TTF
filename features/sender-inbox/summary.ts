import type { Intent, Profile, ReplyIntent } from "@/core/contract";

export function isFatalSpeechError(error?: string): boolean {
  return error !== "canceled" && error !== "interrupted";
}

export function voiceRequestPayload(
  text: string,
  profile: Pick<Profile, "voiceId" | "language"> & Partial<Pick<Profile, "name">>,
) {
  return {
    text: text.trim(),
    language: profile.language,
    ...(profile.voiceId ? { voiceId: profile.voiceId } : {}),
    ...(profile.name?.trim() ? { senderName: profile.name.trim() } : {}),
  };
}

export function shouldShowSummary(reply: ReplyIntent, sender: Profile, compact: boolean): boolean {
  if (!reply.summary?.trim()) return false;
  if (reply.answer === "info") return true;
  if (compact) return false;
  if (sender.verbosity === "long" || reply.answer === "counter") return true;
  const srcLang = reply.original.language?.split("-")[0].toLowerCase();
  const dstLang = sender.language.split("-")[0].toLowerCase();
  return !!srcLang && srcLang !== dstLang;
}

export function summarize(intent: Intent, replies: ReplyIntent[], profiles: Profile[], sender: Profile) {
  const people = new Map(profiles.map(p => [p.id, p.name]));
  const latest = new Map<string, ReplyIntent>();
  for (const r of replies) {
    if (r.intentId !== intent.id || !Number.isFinite(Date.parse(r.createdAt))) continue;
    const prev = latest.get(r.fromId);
    if (!prev || Date.parse(r.createdAt) >= Date.parse(prev.createdAt)) latest.set(r.fromId, r);
  }
  const rows = [...new Set(intent.recipientIds)].map(id => ({
    id, name: people.get(id) ?? id, reply: latest.get(id),
  }));
  const english = /^en\b/i.test(sender.language);
  const pending = rows.filter(r => !r.reply).length;
  const notes = rows.filter(r => r.reply?.answer === "info").length;
  const noteText = english ? `${notes} comment${notes === 1 ? "" : "s"}` :
    `${notes} Rückmeldung${notes === 1 ? "" : "en"}`;
  if (intent.kind === "info") {
    const headline = notes ? noteText : english ? "No comments" : "Keine Rückmeldungen";
    return { rows: rows.filter(r => r.reply), pending: 0, headline };
  }
  const yes = rows.filter(r => r.reply?.answer === "yes").length;
  const no = rows.filter(r => r.reply?.answer === "no").length;
  const parts: string[] = [];
  if (intent.kind === "choice") {
    let votes = 0;
    const validIds = new Set((intent.options ?? []).map(o => o.id));
    for (const option of intent.options ?? []) {
      const count = rows.filter(r => r.reply?.answer === "choice" && r.reply.optionId === option.id).length;
      if (count) parts.push(`${option.label} (${count})`);
      votes += count;
    }
    const otherVotes = rows.filter(r => r.reply?.answer === "choice" && (!r.reply.optionId || !validIds.has(r.reply.optionId))).length;
    if (otherVotes) {
      votes += otherVotes;
      parts.push(english ? `Other (${otherVotes})` : `Sonstige (${otherVotes})`);
    }
    parts.unshift(`${votes}/${rows.length} ${english ? "voted" : "abgestimmt"}`);
  } else {
    parts.push(`${yes}/${rows.length} ${english ? "accepted" : "zugesagt"}`);
  }
  if (no) parts.push(english ? `${no} declined` : `${no} Absage${no > 1 ? "n" : ""}`);
  if (notes) parts.push(noteText);
  for (const { name, reply } of rows) {
    if (reply?.answer !== "counter") continue;
    const proposal = reply.counterProposal?.trim();
    parts.push(proposal
      ? english ? `${name} suggests ${proposal}` : `${name} schlägt ${proposal} vor`
      : english ? `${name} has an alternative` : `${name} hat einen Gegenvorschlag`);
  }
  return { rows, pending, headline: parts.join(" · ") };
}
