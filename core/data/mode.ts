import { isSupabaseConfigured } from "./client";

/**
 * Datenquelle:
 * - `supabase` – Postgres + Realtime, Geräte übergreifend
 * - `local` – localStorage + BroadcastChannel, nur Tabs im selben Browser
 *   (Split-Screen ohne Netz)
 *
 * `local`, wenn Supabase nicht konfiguriert ist, `NEXT_PUBLIC_DATA_MODE=local`
 * gesetzt ist oder im Browser `setDataMode("local")` aufgerufen wurde.
 */
export type DataMode = "supabase" | "local";

const MODE_KEY = "ttf:mode";

const hasWindow = () => typeof window !== "undefined";

export function getDataMode(): DataMode {
  if (!isSupabaseConfigured()) return "local";
  if (process.env.NEXT_PUBLIC_DATA_MODE === "local") return "local";
  if (hasWindow()) {
    try {
      if (window.localStorage.getItem(MODE_KEY) === "local") return "local";
    } catch {
      // localStorage gesperrt (z. B. Safari privat) → Standard
    }
  }
  return "supabase";
}

/** Modus im Browser umschalten (z. B. Notfall-Schalter auf `/stage`); danach neu laden. */
export function setDataMode(mode: DataMode): void {
  if (!hasWindow()) return;
  if (mode === "local") window.localStorage.setItem(MODE_KEY, "local");
  else window.localStorage.removeItem(MODE_KEY);
}

export const isLocalMode = (): boolean => getDataMode() === "local";
