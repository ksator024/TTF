// „Anmelden“ ohne Passwort: Das Gerät merkt sich das Profil, das per Link geöffnet
// oder im Onboarding angelegt wurde. Echte Auth (E-Mail, 2FA) kommt später.
import type { ProfileId } from "@/core/contract";

const ME_KEY = "ttf:profiles:me";
const PREFS_KEY = "ttf:profiles:prefs:";

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export const getMe = (): ProfileId | null => storage()?.getItem(ME_KEY) ?? null;
export const setMe = (id: ProfileId) => storage()?.setItem(ME_KEY, id);
export const clearMe = () => storage()?.removeItem(ME_KEY);

/** Profil-Link für andere Geräte. */
export const profileUrl = (id: ProfileId) =>
  `${typeof window === "undefined" ? "" : window.location.origin}/r/${encodeURIComponent(id)}`;

/** Holt die Profil-ID aus einem eingefügten Link oder nimmt die Eingabe als ID. */
export function idFromInput(input: string): ProfileId | null {
  const s = input.trim();
  if (!s) return null;
  const m = s.match(/\/r\/([^/?#]+)/);
  return decodeURIComponent(m ? m[1] : s);
}

/**
 * Antworten aus dem Onboarding, die das `Profile` (noch) nicht abbildet
 * (Sprache je Kontext, Medium je Situation). Bis der Core das Profil erweitert,
 * nur auf diesem Gerät gespeichert.
 */
export const savePrefs = (id: ProfileId, prefs: unknown) =>
  storage()?.setItem(PREFS_KEY + id, JSON.stringify(prefs));
