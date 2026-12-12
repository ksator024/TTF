// messenger · Seed „Messe-Team“ – Demo-Daten (einzige Stelle mit Personennamen in diesem Feature).
import type { Profile } from "@/core/contract";

/**
 * Stimme der Absenderin. Der Klon aus dem Core-Seed (#74) existiert im ElevenLabs-Konto des Deploys nicht
 * (HTTP 404 voice_not_found → Browser-Stimme). Bis dahin eine Standardstimme von ElevenLabs („Sarah“), mehrsprachig.
 */
export const DEMO_VOICE = "EXAVITQu4vr4xnSDxMaL";

export const SEED_PROFILES: Profile[] = [
  { id: "m-lisa", name: "Lisa Berger", language: "de", needs: ["text", "audio"], verbosity: "short", situation: "default", voiceId: DEMO_VOICE },
  { id: "m-tom", name: "Tom Weber", language: "de", needs: ["text"], verbosity: "short", situation: "meeting" },
  { id: "m-aiko", name: "Aiko Tanaka", language: "ja", needs: ["audio", "text"], verbosity: "short", situation: "driving" },
  { id: "m-markus", name: "Markus Huber", language: "de", needs: ["visual", "text"], verbosity: "short", situation: "default" },
];

export const SEED_IDS = new Set(SEED_PROFILES.map((p) => p.id));

/** Benannte Gruppen: Teilnehmer (inkl. Absender) → Name. */
export const SEED_GROUPS: { name: string; members: string[] }[] = [
  { name: "Messe-Team", members: ["m-lisa", "m-tom", "m-aiko", "m-markus"] },
];
