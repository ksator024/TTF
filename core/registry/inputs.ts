import type { InputAdapter } from "@/core/contract";

/**
 * Client-Registry für InputAdapter: jedes `features/<name>/input.ts`
 * mit `export default defineInputs([...])`. Läuft im Browser.
 */
const modules = import.meta.glob<{ default?: InputAdapter[] }>("/features/*/input.ts", { eager: true });

/** InputAdapter aller aktiven Features (`enabledFeatures` kommt als Prop vom Server). */
export function getInputAdapters(
  enabledFeatures: string[],
  usage?: "intent" | "reply",
): InputAdapter[] {
  const enabled = new Set(enabledFeatures);
  return Object.entries(modules)
    .filter(([path]) => enabled.has(path.split("/")[2]))
    .flatMap(([, mod]) => mod.default ?? [])
    .filter((a) => !usage || a.usage.includes(usage));
}
