// output-voice · OutputAdapter nach Core-Vertrag (@/core/contract). Läuft auf dem Server.
import type { OutputAdapter, OutputContext, Rendering } from "@/core/contract";
import { POST as renderMessage } from "@/features/render-message/route";
import { asSpeech, fallbackRendering } from "./speech";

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

  // Text kommt von render-message (#31/#32): kurz und vorlesbar in Profilsprache.
  async render({ intent, profile, situation }: OutputContext): Promise<Rendering> {
    try {
      const res = await renderMessage(
        new Request("http://internal/api/f/render-message", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ intent, profile, situation }),
        }),
      );
      if (!res.ok) throw new Error(`render-message ${res.status}`);
      return asSpeech((await res.json()) as Rendering);
    } catch (err) {
      console.warn("[output-voice] render-message nicht verfügbar, lese Original vor", err);
      return fallbackRendering(intent, profile.id);
    }
  },
};

export { asSpeech, fallbackRendering, toVoiceRequest } from "./speech";
