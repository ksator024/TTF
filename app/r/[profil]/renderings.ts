import "server-only";
import type { Intent, OutputAdapter, OutputContext, Rendering } from "@/core/contract";

/**
 * Cache pro Server-Instanz: dieselbe Nachricht für dasselbe Profil in derselben Situation
 * wird nur einmal gerendert (render-message ruft das LLM auf). Fehlgeschlagene Renderings
 * werden nicht gespeichert.
 */
const cache = new Map<string, Promise<Rendering>>();
const MAX_ENTRIES = 200;

export function renderCached(adapter: OutputAdapter, ctx: Omit<OutputContext, "intent">, intent: Intent) {
  const key = [adapter.id, intent.id, ctx.profile.id, ctx.situation, ctx.profile.language].join("|");
  const hit = cache.get(key);
  if (hit) return hit;

  const pending = adapter.render({ ...ctx, intent });
  cache.set(key, pending);
  pending.then(
    // Notfall-Fallback (LLM nicht erreichbar) nicht festhalten → nächster Refresh versucht es erneut.
    (r) => (r as Rendering & { isFallback?: boolean }).isFallback && cache.delete(key),
    () => cache.delete(key),
  );
  if (cache.size > MAX_ENTRIES) cache.delete(cache.keys().next().value!);
  return pending;
}
