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
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { error?: unknown } | null;
    const message = typeof body?.error === "string" && body.error.trim()
      ? body.error.trim()
      : "Vorschau nicht verfügbar. Dein Entwurf bleibt erhalten.";
    throw Error(message);
  }
  const result: Intent = await response.json();
  if (!result.id || !result.summary || result.senderId !== senderId || result.original?.text !== original.text ||
      !Array.isArray(result.recipientIds) || result.recipientIds.length !== recipientIds.length ||
      !recipientIds.every(id => result.recipientIds.includes(id))) {
    throw Error("Die Vorschau passt nicht zum Entwurf. Bitte erneut prüfen.");
  }
  return result;
}

function matchesIntent(saved: Intent, intent: Intent) {
  return saved.senderId === intent.senderId &&
    saved.original.text === intent.original.text &&
    saved.recipientIds.length === intent.recipientIds.length &&
    intent.recipientIds.every(id => saved.recipientIds.includes(id));
}

// Keep one ID even if the connection drops just after the database accepted a send.
export async function deliver(
  intent: Intent,
  recording?: Blob,
  signal?: AbortSignal,
  onAudioUploaded?: (url: string) => void,
) {
  signal?.throwIfAborted();
  const saved = await getIntent(intent.id);
  if (saved) {
    if (!matchesIntent(saved, intent)) {
      throw Error("Eine andere Nachricht mit derselben ID existiert bereits.");
    }
    return saved;
  }
  const people = new Set((await participants(intent.senderId)).map(p => p.id));
  if (!people.has(intent.senderId)) {
    throw Error("Absender-Profil existiert nicht in der Datenbank.");
  }
  if (!intent.recipientIds.every(id => people.has(id))) {
    throw Error("Mindestens ein ausgewähltes Empfänger-Profil ist nicht mehr verfügbar.");
  }
  signal?.throwIfAborted();
  let original = intent.original;
  if (recording && !intent.original.audioUrl) {
    try {
      const audioUrl = await uploadAudio(recording);
      onAudioUploaded?.(audioUrl);
      original = { ...intent.original, audioUrl };
    } catch {
      throw Error("Audio-Upload fehlgeschlagen. Bitte erneut versuchen oder die Aufnahme unter „Bearbeiten“ entfernen.");
    }
  }
  signal?.throwIfAborted();
  try {
    return await createIntent({ ...intent, original, createdAt: new Date().toISOString() });
  } catch {
    const existing = await getIntent(intent.id).catch(() => null);
    if (existing && matchesIntent(existing, intent)) return existing;
    throw Error("Versand nicht bestätigt. Bitte erneut versuchen oder die Empfänger prüfen.");
  }
}
