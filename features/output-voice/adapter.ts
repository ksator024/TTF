// output-voice · OutputAdapter nach Core-Vertrag (@/core/contract).
import type { OutputAdapter, OutputContext, Profile, Rendering } from "@/core/contract";
import type { VoiceRequest } from "./client/player";

export const outputVoice: OutputAdapter = {
  id: "output-voice",
  medium: "speech",

  score({ profile, situation }) {
    if (profile.needs[0] === "visual" && !profile.needs.includes("audio")) return 0; // z. B. gehörlos
    if (situation === "driving") return 10; // Hände/Augen nicht frei → vorlesen
    if (situation === "meeting") return 0; // im Meeting nie laut vorlesen
    if (profile.needs[0] === "audio") return 6;
    if (profile.needs.includes("audio")) return 2;
    return 0;
  },

  // Platzhalter, bis render-message (#31) steht: kurzer Satz aus summary + Kontext.
  async render({ intent, profile }: OutputContext): Promise<Rendering> {
    const details = intent.context.map((c) => c.value).join(", ");
    return {
      intentId: intent.id,
      profileId: profile.id,
      text: details ? `${intent.summary} (${details})` : intent.summary,
      language: intent.language,
      length: "short",
      medium: "speech",
      adapterId: "output-voice",
      actions: [],
      tone: intent.emotion,
    };
  },
};

/** Rendering + Absender-Profil → Anfrage an /api/output-voice. Voice-ID kommt vom ABSENDER. */
export function toVoiceRequest(rendering: Rendering, sender?: Pick<Profile, "voiceId">): VoiceRequest {
  return {
    text: rendering.text,
    language: rendering.language,
    // Sehr schwache Emotion → neutral vorlesen statt überzeichnen.
    emotion: rendering.tone.intensity < 0.2 ? "neutral" : rendering.tone.label,
    voiceId: sender?.voiceId,
  };
}
