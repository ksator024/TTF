/**
 * Feature-Flags. Reihenfolge (spätere gewinnen):
 * 1. `enabled` im Manifest (Default: an)
 * 2. Umgebungsvariable `TTF_FLAGS`, z. B. `TTF_FLAGS="output-voice:off,input-gesture:on"`
 * 3. Query `?flags=output-voice:off` – nur für diesen Aufruf, zum Testen auf der deployten Version
 */
export type FlagOverrides = Record<string, boolean>;

const ON = new Set(["on", "1", "true", "an"]);
const OFF = new Set(["off", "0", "false", "aus"]);

/** "a:off,b:on" → { a: false, b: true }. Unbekannte Werte werden ignoriert. */
export function parseFlags(spec: string | string[] | null | undefined): FlagOverrides {
  const raw = Array.isArray(spec) ? spec.join(",") : (spec ?? "");
  const result: FlagOverrides = {};
  for (const part of raw.split(",")) {
    const [name, value = "on"] = part.split(":").map((s) => s.trim());
    if (!name) continue;
    const v = value.toLowerCase();
    if (ON.has(v)) result[name] = true;
    else if (OFF.has(v)) result[name] = false;
  }
  return result;
}

/** Overrides aus `TTF_FLAGS` + Query (Query gewinnt). */
export function flagOverrides(query?: string | string[] | null): FlagOverrides {
  return { ...parseFlags(process.env.TTF_FLAGS), ...parseFlags(query) };
}
