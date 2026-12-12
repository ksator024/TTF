import { defineFeature } from "@/core/registry/types";
import { Onboarding } from "./Onboarding";
import { ProfileRolePanel, ProfilesStagePanel } from "./panels";
import { handleVoiceClone } from "./server/voice-clone";

/**
 * profiles (#29): Onboarding = Anmelden per Profil-Link oder neues Profil in 4 Schritten
 * (Barrieren → Sprache → Medium-Quiz → Stimmenprofil via ElevenLabs).
 * API: POST /api/f/profiles/voice
 */
export default defineFeature({
  id: "profiles",
  title: "Profile & Onboarding",
  HomePanel: Onboarding,
  RolePanel: ProfileRolePanel,
  StagePanel: ProfilesStagePanel,
  api: {
    POST(req, { path }) {
      if (path.join("/") === "voice") return handleVoiceClone(req);
      return Response.json({ error: "Unbekannter Pfad." }, { status: 404 });
    },
  },
});
