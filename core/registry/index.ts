import "server-only";
import type { OutputAdapter, OutputContext } from "@/core/contract";
import { flagOverrides, type FlagOverrides } from "./flags";
import type { FeatureManifest } from "./types";

export * from "./types";
export { flagOverrides, parseFlags, type FlagOverrides } from "./flags";

/** Auto-Discovery: jedes `features/<name>/feature.ts(x)` (Turbopack `import.meta.glob`). */
const modules = import.meta.glob<{ default?: FeatureManifest }>(
  ["/features/*/feature.ts", "/features/*/feature.tsx"],
  { eager: true },
);

function load(): FeatureManifest[] {
  const features: FeatureManifest[] = [];
  const seen = new Set<string>();
  for (const [path, mod] of Object.entries(modules)) {
    const folder = path.split("/")[2];
    const manifest = mod.default;
    if (!manifest) throw new Error(`${path}: kein \`export default defineFeature({...})\``);
    if (manifest.id !== folder) {
      throw new Error(`${path}: id "${manifest.id}" muss dem Ordnernamen "${folder}" entsprechen`);
    }
    if (seen.has(folder)) throw new Error(`${path}: feature.ts und feature.tsx gleichzeitig`);
    seen.add(folder);
    for (const adapter of manifest.outputs ?? []) {
      if (adapter.id !== folder) {
        throw new Error(`${path}: OutputAdapter-id "${adapter.id}" muss "${folder}" sein`);
      }
    }
    features.push(manifest);
  }
  return features;
}

const all = load();

/** Alle gefundenen Features, unabhängig vom Flag. */
export function allFeatures(): FeatureManifest[] {
  return all;
}

export function isEnabled(feature: FeatureManifest, overrides: FlagOverrides = flagOverrides()): boolean {
  return overrides[feature.id] ?? feature.enabled ?? true;
}

/** Aktive Features. `overrides` z. B. aus `flagOverrides(searchParams.flags)`. */
export function enabledFeatures(overrides: FlagOverrides = flagOverrides()): FeatureManifest[] {
  return all.filter((f) => isEnabled(f, overrides));
}

export function getFeature(id: string, features: FeatureManifest[] = enabledFeatures()) {
  return features.find((f) => f.id === id);
}

/** Bester OutputAdapter für Profil + Situation (höchster `score` > 0), sonst undefined. */
export function pickOutput(
  ctx: Omit<OutputContext, "intent">,
  features: FeatureManifest[] = enabledFeatures(),
): OutputAdapter | undefined {
  let best: { adapter: OutputAdapter; score: number } | undefined;
  for (const adapter of features.flatMap((f) => f.outputs ?? [])) {
    const score = adapter.score(ctx);
    if (score > 0 && (!best || score > best.score)) best = { adapter, score };
  }
  return best?.adapter;
}
