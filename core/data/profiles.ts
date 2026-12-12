import type { Profile, ProfileId, Situation } from "@/core/contract";
import { mockProfiles } from "@/core/mocks/profiles";
import { getSupabase, unwrap } from "./client";
import { findRow, newId, readAll, saveRow } from "./local";
import { isLocalMode } from "./mode";
import { profileFromRow, profileToRow, type ProfileRow } from "./rows";

/** Neues Profil; `id` optional (sonst UUID aus der DB, z. B. für Seeds fix vorgeben). */
export type NewProfile = Omit<Profile, "id"> & { id?: ProfileId };

export async function createProfile(p: NewProfile): Promise<Profile> {
  if (isLocalMode()) return saveRow("profiles", { ...p, id: p.id ?? newId() });
  const row = unwrap(
    await getSupabase().from("profiles").insert(profileToRow(p)).select().single<ProfileRow>(),
    "Profil anlegen",
  );
  return profileFromRow(row);
}

/** Anlegen oder überschreiben (für Seed „Demo-Team“). */
export async function upsertProfiles(ps: Profile[]): Promise<Profile[]> {
  if (isLocalMode()) return ps.map((p) => saveRow("profiles", p));
  const rows = unwrap(
    await getSupabase().from("profiles").upsert(ps.map(profileToRow)).select().returns<ProfileRow[]>(),
    "Profile upserten",
  );
  return rows.map(profileFromRow);
}

export async function getProfile(id: ProfileId): Promise<Profile | null> {
  // Lokal ohne gespeicherte Profile: Seed „Demo-Team“ (u. a. Voice-ID des Demo-Absenders).
  if (isLocalMode()) return findRow("profiles", id) ?? mockProfiles.find((p) => p.id === id) ?? null;
  const res = await getSupabase().from("profiles").select().eq("id", id).maybeSingle<ProfileRow>();
  if (res.error) throw new Error(`Profil lesen: ${res.error.message}`);
  return res.data ? profileFromRow(res.data) : null;
}

export async function listProfiles(): Promise<Profile[]> {
  if (isLocalMode()) return readAll("profiles");
  const rows = unwrap(
    await getSupabase().from("profiles").select().order("created_at").returns<ProfileRow[]>(),
    "Profile lesen",
  );
  return rows.map(profileFromRow);
}

export async function updateProfile(id: ProfileId, patch: Partial<Omit<Profile, "id">>): Promise<Profile> {
  if (isLocalMode()) {
    const cur = findRow("profiles", id);
    if (!cur) throw new Error(`Profil ändern: ${id} nicht gefunden`);
    return saveRow("profiles", { ...cur, ...patch, id });
  }
  const row = unwrap(
    await getSupabase().from("profiles").update(profileToRow(patch)).eq("id", id).select().single<ProfileRow>(),
    "Profil ändern",
  );
  return profileFromRow(row);
}

export const setSituation = (id: ProfileId, situation: Situation) => updateProfile(id, { situation });
