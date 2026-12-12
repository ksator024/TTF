import type { Intent, Original } from "@/core/contract";
import { createIntent, getIntent, isLocalMode, listProfiles, uploadAudio } from "@/core/data";
import { mockProfiles } from "@/core/mocks/profiles";

// Match the registry's demo profiles in a fresh local browser. Never seed the shared DB here.
export async function participants(senderId: string) {
  const people = await listProfiles();
  if (!people.length && isLocalMode() && mockProfiles.some(p => p.id === senderId)) return mockProfiles;
  return people;
}

export async function prepare(senderId: string, recipients: string[], original: Original, signal: AbortSignal) {
  const recipientIds = [...new Set(recipients)];
  if (!senderId || !recipientIds.length || recipientIds.includes(senderId) ||
      !original.text.trim() || original.text.length > 4000) {
    throw Error("Bitte Text und Empfänger prüfen.");
  }
  const response = await fetch("/api/f/intent-extract", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ senderId, recipientIds, original }),
    signal,
  });
  if (!response.ok) throw Error("Vorschau nicht verfügbar. Dein Entwurf bleibt erhalten.");
  const result: Intent = await response.json();
  if (!result.id || !result.summary || result.senderId !== senderId || result.original?.text !== original.text ||
      !Array.isArray(result.recipientIds) || result.recipientIds.length !== recipientIds.length ||
      !recipientIds.every(id => result.recipientIds.includes(id))) {
    throw Error("Die Vorschau passt nicht zum Entwurf. Bitte erneut prüfen.");
  }
  return result;
}

// Keep one ID even if the connection drops just after the database accepted a send.
export async function deliver(intent: Intent, recording?: Blob, signal?: AbortSignal) {
  signal?.throwIfAborted();
  const saved = await getIntent(intent.id);
  if (saved) {
    if (saved.senderId !== intent.senderId || saved.original.text !== intent.original.text ||
        saved.recipientIds.length !== intent.recipientIds.length ||
        !intent.recipientIds.every(id => saved.recipientIds.includes(id))) {
      throw Error("Unrelated stored message");
    }
    return saved;
  }
  const people = new Set((await participants(intent.senderId)).map(p => p.id));
  if (!people.has(intent.senderId) || !intent.recipientIds.every(id => people.has(id))) {
    throw Error("Profile unavailable");
  }
  signal?.throwIfAborted();
  const original = recording
    ? { ...intent.original, audioUrl: await uploadAudio(recording) }
    : intent.original;
  signal?.throwIfAborted();
  return createIntent({ ...intent, original, createdAt: new Date().toISOString() });
}
