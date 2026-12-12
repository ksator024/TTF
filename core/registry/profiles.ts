import "server-only";
import type { Profile } from "@/core/contract";
import { getProfile, listProfiles } from "@/core/data";
import { mockProfiles } from "@/core/mocks";

/**
 * Profile für Server-Routen: aus `@/core/data` (Supabase); im lokalen Modus,
 * ohne Treffer oder bei Fehler Fallback auf den Seed „Demo-Team“.
 */
export async function findProfile(id: string): Promise<Profile | undefined> {
  try {
    const p = await getProfile(id);
    if (p) return p;
  } catch (e) {
    console.warn("[registry] Profil lesen fehlgeschlagen, nutze Seed:", e);
  }
  return mockProfiles.find((p) => p.id === id);
}

export async function allProfiles(): Promise<Profile[]> {
  try {
    const ps = await listProfiles();
    if (ps.length) return ps;
  } catch (e) {
    console.warn("[registry] Profile lesen fehlgeschlagen, nutze Seed:", e);
  }
  return mockProfiles;
}
