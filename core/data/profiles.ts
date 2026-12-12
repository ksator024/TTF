import type { Profile, ProfileId } from "@/core/contract";
import { mockProfiles } from "@/core/mocks";

/** Vorläufig aus dem Seed „Demo-Team“; wird durch die Datenschicht (Supabase) ersetzt. */
export async function listProfiles(): Promise<Profile[]> {
  return mockProfiles;
}

export async function getProfile(id: ProfileId): Promise<Profile | undefined> {
  return (await listProfiles()).find((p) => p.id === id);
}
