import type { Profile, ProfileId, Situation } from "@/core/contract";
import { getSupabase, unwrap } from "./client";
import { profileFromRow, profileToRow, type ProfileRow } from "./rows";

/** Neues Profil; `id` optional (sonst UUID aus der DB, z. B. für Seeds fix vorgeben). */
export type NewProfile = Omit<Profile, "id"> & { id?: ProfileId };

export async function createProfile(p: NewProfile): Promise<Profile> {
  const row = unwrap(
    await getSupabase().from("profiles").insert(profileToRow(p)).select().single<ProfileRow>(),
    "Profil anlegen",
  );
  return profileFromRow(row);
}

/** Anlegen oder überschreiben (für Seed „Demo-Team“). */
export async function upsertProfiles(ps: Profile[]): Promise<Profile[]> {
  const rows = unwrap(
    await getSupabase().from("profiles").upsert(ps.map(profileToRow)).select().returns<ProfileRow[]>(),
    "Profile upserten",
  );
  return rows.map(profileFromRow);
}

export async function getProfile(id: ProfileId): Promise<Profile | null> {
  const res = await getSupabase().from("profiles").select().eq("id", id).maybeSingle<ProfileRow>();
  if (res.error) throw new Error(`Profil lesen: ${res.error.message}`);
  return res.data ? profileFromRow(res.data) : null;
}

export async function listProfiles(): Promise<Profile[]> {
  const rows = unwrap(
    await getSupabase().from("profiles").select().order("created_at").returns<ProfileRow[]>(),
    "Profile lesen",
  );
  return rows.map(profileFromRow);
}

export async function updateProfile(id: ProfileId, patch: Partial<Omit<Profile, "id">>): Promise<Profile> {
  const row = unwrap(
    await getSupabase().from("profiles").update(profileToRow(patch)).eq("id", id).select().single<ProfileRow>(),
    "Profil ändern",
  );
  return profileFromRow(row);
}

export const setSituation = (id: ProfileId, situation: Situation) => updateProfile(id, { situation });
