import type { OutputAdapter, RenderAction } from "@/core/contract";
import { defineFeature } from "@/core/registry/types";
import { BeispielView } from "./view";

/**
 * Beispiel-Feature: zeigt, wie sich ein Feature selbst einhängt.
 * Einfacher Text-Fallback mit niedrigem Score – echte Output-Features (score > 1) gewinnen.
 * Ausschalten: `?flags=beispiel:off` bzw. `TTF_FLAGS=beispiel:off`.
 */
const output: OutputAdapter = {
  id: "beispiel",
  medium: "text",
  score: () => 1,
  async render({ intent, profile }) {
    const actions: RenderAction[] =
      intent.kind === "yes_no"
        ? [
            { id: "yes", label: "Ja", answer: "yes" },
            { id: "no", label: "Nein", answer: "no" },
          ]
        : (intent.options ?? []).map((o) => ({ id: o.id, label: o.label, answer: "choice", optionId: o.id }));
    return {
      intentId: intent.id,
      profileId: profile.id,
      text: intent.summary,
      language: intent.language,
      length: "short",
      medium: "text",
      adapterId: "beispiel",
      actions,
      tone: intent.emotion,
    };
  },
};

export default defineFeature({
  id: "beispiel",
  title: "Beispiel (Text-Fallback)",
  outputs: [output],
  OutputView: BeispielView,
});
