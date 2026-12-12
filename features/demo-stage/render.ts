// demo-stage · Darstellung je Teilnehmer: dieselbe Anfrage wie die Geräte (render-message),
// pro Intent + Profil + Situation nur einmal. Scheitert sie, zeigt die Bühne die Kernaussage.
import type { Intent, Profile, Rendering } from "@/core/contract";

export type StageRendering = Rendering & { isFallback?: boolean; resolvedAt: number };

const cache = new Map<string, Promise<StageRendering>>();
const TIMEOUT_MS = 15000;

export const renderKey = (intent: Intent, profile: Profile) =>
  [intent.id, profile.id, profile.situation, profile.language, profile.needs.join(",")].join("|");

export function renderFor(intent: Intent, profile: Profile): Promise<StageRendering> {
  const key = renderKey(intent, profile);
  const hit = cache.get(key);
  if (hit) return hit;
  const pending = fetchRendering(intent, profile);
  cache.set(key, pending);
  pending.then((r) => r.isFallback && cache.delete(key));
  return pending;
}

async function fetchRendering(intent: Intent, profile: Profile): Promise<StageRendering> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch("/api/f/render-message", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ intent, profile, situation: profile.situation }),
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`render-message ${res.status}`);
    const r = (await res.json()) as Rendering & { isFallback?: boolean };
    if (!r || typeof r.text !== "string") throw new Error("render-message: leere Antwort");
    return { ...r, actions: r.actions ?? [], resolvedAt: Date.now() };
  } catch (err) {
    console.warn("[demo-stage] render-message nicht verfügbar, zeige Kernaussage", err);
    return fallback(intent, profile);
  } finally {
    clearTimeout(timer);
  }
}

function fallback(intent: Intent, profile: Profile): StageRendering {
  const details = intent.context.map((c) => c.value).join(" · ");
  return {
    intentId: intent.id,
    profileId: profile.id,
    text: details ? `${intent.summary} (${details})` : intent.summary,
    language: intent.language,
    length: "short",
    medium: "text",
    adapterId: "fallback",
    actions: [],
    tone: intent.emotion,
    isFallback: true,
    resolvedAt: Date.now(),
  };
}
