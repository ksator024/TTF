// output-buttons · OutputAdapter: Kurzform in einer Zeile + Aktionsbuttons, wenn keine Zeit ist (Meeting, beschäftigt).
// Läuft auf dem Server (Registry ruft render() auf). Der Text kommt von render-message (#31/#32).
import type { Intent, OutputAdapter, OutputContext, RenderAction, Rendering } from "@/core/contract";
import { POST as renderMessage } from "@/features/render-message/route";

export type ButtonsRendering = Rendering & { isFallback?: boolean };

export const outputButtons: OutputAdapter = {
  id: "output-buttons",
  medium: "button",

  score({ situation }) {
    // Meeting gewinnt vor allem anderen: eine Zeile lesen, ein Tipp antworten.
    // Sport (busy) gehört der visuellen Karte mit Gesten-Antwort (output-visual).
    if (situation === "meeting") return 12;
    return 0;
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
      const rendering = (await res.json()) as ButtonsRendering;
      return { ...rendering, adapterId: "output-buttons", medium: "button", length: "short" };
    } catch (err) {
      console.warn("[output-buttons] render-message nicht verfügbar, zeige Original", err);
      return fallback(intent, profile.id, profile.language);
    }
  },
};

/** Kurzform aus dem Intent selbst – sichtbar als Fallback markiert. */
function fallback(intent: Intent, profileId: string, language: string): ButtonsRendering {
  const facts = intent.context.map((c) => c.value);
  return {
    intentId: intent.id,
    profileId,
    text: [intent.topic, ...facts].join(" · "),
    language: intent.language,
    length: "short",
    medium: "button",
    adapterId: "output-buttons",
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
