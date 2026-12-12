// messenger · Seed „Team“: genau 3 Testprofile für uns – Demo-Daten (einzige Stelle mit Personennamen in diesem Feature).
import type { Profile } from "@/core/contract";

/** Lisas geklonte Stimme (#74). Liegt sie nicht im ElevenLabs-Konto des Deploys, greift FALLBACK_VOICE. */
export const DEMO_VOICE = "X24RLWYDIeMiMSGYB7Nq";
/** ElevenLabs-Standardstimme „Sarah“ (mehrsprachig) als Rückfall vor der Browser-Stimme. */
export const FALLBACK_VOICE = "EXAVITQu4vr4xnSDxMaL";

export const SEED_PROFILES: Profile[] = [
  { id: "m-lisa", name: "Lisa Berger", language: "de", needs: ["text", "audio"], verbosity: "short", situation: "default", voiceId: DEMO_VOICE },
  { id: "m-tom", name: "Tom Weber", language: "de", needs: ["text"], verbosity: "short", situation: "meeting" },
  { id: "m-aiko", name: "Aiko Tanaka", language: "ja", needs: ["audio", "text"], verbosity: "short", situation: "driving" },
];

export const SEED_IDS = new Set(SEED_PROFILES.map((p) => p.id));

/** Profile der Beamer-Seite /demo (demo-regie) – müssen in „Neuer Chat“ wählbar bleiben. */
export const DEMO_STAGE_IDS = new Set(["m-fabio", "m-franz"]);

/** Wer in Listen auftaucht: die 3 Testprofile, die /demo-Profile und die Jury. Alte Profile bleiben in der DB, werden aber nicht gezeigt. */
export const isListed = (id: string) => SEED_IDS.has(id) || DEMO_STAGE_IDS.has(id) || id.startsWith("j-");

/** Benannte Gruppen: Teilnehmer (inkl. Absender) → Name. */
export const SEED_GROUPS: { name: string; members: string[] }[] = [
  { name: "Team", members: ["m-lisa", "m-tom", "m-aiko"] },
];
