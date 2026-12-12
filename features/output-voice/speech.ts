// output-voice · Hilfen ohne Server-Abhängigkeiten – im Server (adapter.ts) und im Client nutzbar.
import type { Intent, Profile, Rendering } from "@/core/contract";
import type { VoiceRequest } from "./client/player";

/** Wir lesen vor – auch wenn render-message für die Situation etwas anderes vorschlägt. */
export function asSpeech(rendering: Rendering): Rendering {
  return { ...rendering, adapterId: "output-voice", medium: "speech" };
}

/** Original ohne Übersetzung: kurzer Satz aus summary + Kontext. */
export function fallbackRendering(intent: Intent, profileId: string): Rendering {
  const details = intent.context.map((c) => c.value).join(", ");
  return {
    intentId: intent.id,
    profileId,
    text: details ? `${intent.summary} (${details})` : intent.summary,
    language: intent.language,
    length: "short",
    medium: "speech",
    adapterId: "output-voice",
    actions: [],
    tone: intent.emotion,
  };
}

/** Rendering + Absender-Profil → Anfrage an /api/output-voice. Voice-ID kommt vom ABSENDER. */
export function toVoiceRequest(
  rendering: Rendering,
  sender?: Pick<Profile, "voiceId"> & Partial<Pick<Profile, "name">>,
): VoiceRequest {
  return {
    text: rendering.text,
    language: rendering.language,
    // Sehr schwache Emotion → neutral vorlesen statt überzeichnen.
    emotion: rendering.tone.intensity < 0.2 ? "neutral" : rendering.tone.label,
    voiceId: sender?.voiceId,
    ...(sender?.name?.trim() ? { senderName: sender.name.trim() } : {}),
  };
}
