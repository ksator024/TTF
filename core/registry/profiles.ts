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

/**
 * Demo-Team für die Vorführung (Messe-Team, Seed in `features/messenger`).
 * Startseite und Bühne zeigen nur diese Profile; Onboarding-Profile und der
 * alte Seed „Demo-Team“ bleiben in der DB, werden aber nicht verlinkt.
 */
export const DEMO_TEAM_IDS = ["m-lisa", "m-tom", "m-aiko", "m-markus"] as const;

/** Profile des Demo-Teams in fester Reihenfolge; fehlen sie (z. B. lokal), alle Profile. */
export async function demoProfiles(): Promise<Profile[]> {
  const all = await allProfiles();
  const byId = new Map(all.map((p) => [p.id, p]));
  const team = DEMO_TEAM_IDS.flatMap((id) => byId.get(id) ?? []);
  return team.length ? team : all;
}
