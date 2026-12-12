// messenger · Server: Intent + Profil → Rendering über den besten OutputAdapter der Registry.
// Gleiche Auswahl wie /r/[profil] (pickOutput), Cache pro Server-Instanz, damit Wiederholungen kein LLM kosten.
import type { Intent, Profile, Rendering, Situation } from "@/core/contract";

const cache = new Map<string, Promise<Rendering>>();
const MAX = 300;
const SITUATIONS: Situation[] = ["default", "meeting", "driving", "busy"];

function isIntent(x: unknown): x is Intent {
  const i = x as Intent;
  return !!i && typeof i.id === "string" && typeof i.summary === "string" && !!i.original && Array.isArray(i.context);
}

function isProfile(x: unknown): x is Profile {
  const p = x as Profile;
  return !!p && typeof p.id === "string" && typeof p.language === "string" && Array.isArray(p.needs);
}

function validLocale(l: unknown): l is string {
  if (typeof l !== "string" || !l.trim()) return false;
  try {
    Intl.getCanonicalLocales(l);
    return true;
  } catch {
    return false;
  }
}

/** Gespeicherte Intents können Lücken haben (z. B. leere Originalsprache aus der Spracherkennung) – render-message lehnt die mit 400 ab. */
function normalize(i: Intent): Intent {
  const original = { ...i.original };
  if (!validLocale(original.language)) delete original.language;
  const label = i.emotion?.label?.trim() || "neutral";
  const intensity = Number.isFinite(i.emotion?.intensity) ? Math.min(1, Math.max(0, i.emotion.intensity)) : 0;
  return {
    ...i,
    topic: i.topic?.trim() || i.summary.slice(0, 48),
    language: validLocale(i.language) ? i.language : original.language ?? "de",
    deadline: i.deadline ?? undefined,
    context: (i.context ?? []).filter((c) => c?.label?.trim() && c?.value?.trim()),
    emotion: { label, intensity },
    original,
  };
}

const base = (l?: string) => (l ?? "").split("-")[0].toLowerCase();

/**
 * render-message verwirft Übersetzungen, die seine Faktenprüfung nicht bestehen, und liefert dann das Original
 * (z. B. kurze Chat-Sätze). Steht das Original in einer anderen Sprache als das Profil, wenigstens wörtlich übersetzen.
 */
async function translateFallback(r: Rendering, intent: Intent, profile: Profile): Promise<Rendering> {
  const shown = r as Rendering & { isFallback?: boolean };
  if (!shown.isFallback || !shown.text?.trim() || base(shown.language) === base(profile.language)) return r;
  try {
    const { POST } = await import("@/features/original-view/route");
    const translate = async (text: string): Promise<string | null> => {
      const res = await POST(
        new Request("http://internal/api/f/original-view", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text, from: shown.language, to: profile.language }),
        }),
      );
      if (!res.ok) return null;
      const t = (await res.json()) as { translation?: string | null };
      return t.translation?.trim() || null;
    };
    const text = await translate(shown.text);
    if (!text) return r;
    // Auswahl-Optionen mitübersetzen (Ja/Nein setzt der Client selbst in der Betrachtersprache).
    const actions = await Promise.all(
      r.actions.map(async (a) => (a.answer === "yes" || a.answer === "no" ? a : { ...a, label: (await translate(a.label).catch(() => null)) ?? a.label })),
    );
    return { ...r, text, actions, language: profile.language, isFallback: false } as Rendering;
  } catch {
    return r;
  }
}

export async function handleRender(req: Request): Promise<Response> {
  const body = (await req.json().catch(() => null)) as { intent?: unknown; profile?: unknown; situation?: unknown } | null;
  if (!body || !isIntent(body.intent) || !isProfile(body.profile)) {
    return Response.json({ error: "intent und profile erwartet." }, { status: 400 });
  }
  const intent = normalize(body.intent);
  const profile = body.profile;
  const situation = SITUATIONS.includes(body.situation as Situation) ? (body.situation as Situation) : profile.situation;

  // Erst zur Laufzeit laden: die Registry lädt dieses Feature selbst (Zyklus beim Modulstart vermeiden).
  const { pickOutput } = await import("@/core/registry");
  const ctx = { profile, situation };
  const adapter = pickOutput(ctx);
  if (!adapter) return Response.json({ error: "Kein Ausgabe-Adapter aktiv." }, { status: 503 });

  const key = [adapter.id, intent.id, profile.id, situation, profile.language].join("|");
  let pending = cache.get(key);
  if (!pending) {
    pending = adapter.render({ ...ctx, intent });
    cache.set(key, pending);
    pending.then(
      (r) => (r as Rendering & { isFallback?: boolean }).isFallback && cache.delete(key),
      () => cache.delete(key),
    );
    if (cache.size > MAX) cache.delete(cache.keys().next().value!);
  }
  try {
    return Response.json(await translateFallback(await pending, intent, profile));
  } catch (e) {
    console.warn("[messenger] Rendering fehlgeschlagen", e);
    return Response.json({ error: "Darstellung nicht verfügbar." }, { status: 502 });
  }
}
