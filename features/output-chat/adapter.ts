// output-chat · OutputAdapter: ausführliche Chat-Nachricht in Profilsprache.
// Läuft auf dem Server (Registry ruft render() auf). Der Text kommt von render-message (#32).
import type { OutputAdapter, OutputContext, Rendering } from "@/core/contract";
import { POST as renderMessage } from "@/features/render-message/route";

export type ChatRendering = Rendering & { isFallback?: boolean };

export const outputChat: OutputAdapter = {
  id: "output-chat",
  medium: "text",

  // Chat ist die Ausgabe, die immer geht → niedriger Grundwert als Rückfall für alle.
  score({ profile, situation }) {
    if (situation === "meeting" || situation === "busy") return 1; // Kurzform (output-buttons) passt besser
    if (situation === "driving") return 1; // Vorlesen (output-voice) passt besser
    if (profile.needs[0] === "text") return 5;
    if (profile.needs.includes("text")) return 2;
    return 1;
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
      const rendering = (await res.json()) as ChatRendering;
      // Wir zeigen es als Chat an – auch wenn render-message für die Situation etwas anderes vorschlägt.
      return { ...rendering, adapterId: "output-chat", medium: "text" };
    } catch (err) {
      console.warn("[output-chat] render-message nicht verfügbar, zeige Original", err);
      return fallback(intent, profile.id);
    }
  },
};

/** Original ohne Übersetzung – sichtbar als Fallback markiert. */
function fallback(intent: OutputContext["intent"], profileId: string): ChatRendering {
  const details = intent.context.map((c) => `${c.label}: ${c.value}`).join(" · ");
  return {
    intentId: intent.id,
    profileId,
    text: details ? `${intent.summary}\n${details}` : intent.summary,
    language: intent.language,
    length: "long",
    medium: "text",
    adapterId: "output-chat",
    actions: [],
    tone: intent.emotion,
    isFallback: true,
  };
}
