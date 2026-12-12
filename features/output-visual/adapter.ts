// output-visual · OutputAdapter: visuelle Karte für Profile, die zuerst sehen statt lesen/hören (z. B. gehörlos).
// Läuft auf dem Server (Registry ruft render() auf). Der Text kommt von render-message (#31/#32).
import type { Intent, OutputAdapter, OutputContext, RenderAction, Rendering } from "@/core/contract";
import { POST as renderMessage } from "@/features/render-message/route";

export type VisualRendering = Rendering & { isFallback?: boolean };

export const outputVisual: OutputAdapter = {
  id: "output-visual",
  medium: "visual",

  score({ profile, situation }) {
    // Sport (busy): Hände am Lenker → große Karte, Antwort per Geste. Gilt für jedes Profil.
    if (situation === "busy") return 15;
    const first = profile.needs[0] === "visual";
    if (!first) return profile.needs.includes("visual") ? 3 : 0;
    // Im Meeting passt die Kurzform (output-buttons) besser, die Karte bleibt Rückfall vor dem Chat.
    if (situation === "meeting") return 2;
    return 8;
  },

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
      const rendering = (await res.json()) as VisualRendering;
      return { ...rendering, adapterId: "output-visual", medium: "visual", length: "short" };
    } catch (err) {
      console.warn("[output-visual] render-message nicht verfügbar, zeige Original", err);
      return fallback(intent, profile.id, profile.language);
    }
  },
};

/** Original ohne Übersetzung – sichtbar als Fallback markiert. */
function fallback(intent: Intent, profileId: string, language: string): VisualRendering {
  return {
    intentId: intent.id,
    profileId,
    text: intent.summary,
    language: intent.language,
    length: "short",
    medium: "visual",
    adapterId: "output-visual",
    actions: fallbackActions(intent, language),
    tone: intent.emotion,
    isFallback: true,
  };
}

function fallbackActions(intent: Intent, language: string): RenderAction[] {
  if (intent.kind === "info") return [];
  if (intent.kind === "choice") {
    return (intent.options ?? []).map((o) => ({ id: `a-${o.id}`, label: o.label, answer: "choice", optionId: o.id }));
  }
  const en = /^en(-|$)/i.test(language);
  return [
    { id: "a-yes", label: en ? "Yes" : "Ja", answer: "yes" },
    { id: "a-no", label: en ? "No" : "Nein", answer: "no" },
  ];
}
