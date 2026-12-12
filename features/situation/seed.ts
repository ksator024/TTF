import type { Profile, Situation } from "@/core/contract";
import { setSituation, upsertProfiles } from "@/core/data";
import { mockProfiles } from "@/core/mocks";

/**
 * Seed „Demo-Team“ laden: legt die Seed-Profile an bzw. setzt sie auf den
 * Ausgangszustand zurück (inkl. Situation). Eigene Profile bleiben unberührt.
 */
export function seedDemoTeam(): Promise<Profile[]> {
  return upsertProfiles(mockProfiles);
}

/**
 * Situation setzen. Existiert das Profil noch nicht in der Datenbank
 * (z. B. Seed-Profil vor dem Laden des Seeds), wird es mit der neuen Situation angelegt.
 */
export async function changeSituation(profile: Profile, situation: Situation): Promise<Profile> {
  try {
    return await setSituation(profile.id, situation);
  } catch {
    const [saved] = await upsertProfiles([{ ...profile, situation }]);
    return saved;
  }
}
