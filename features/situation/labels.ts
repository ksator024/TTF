import type { Profile, Situation } from "@/core/contract";

/** Reihenfolge der Chips. */
export const SITUATIONS: Situation[] = ["default", "driving", "meeting", "busy"];

const LABELS: Record<"de" | "en", Record<Situation, { label: string; icon: string }>> = {
  de: {
    default: { label: "Schreibtisch", icon: "💻" },
    driving: { label: "Auto", icon: "🚗" },
    meeting: { label: "Meeting", icon: "👥" },
    busy: { label: "Wenig Zeit", icon: "⏱️" },
  },
  en: {
    default: { label: "Desk", icon: "💻" },
    driving: { label: "Driving", icon: "🚗" },
    meeting: { label: "Meeting", icon: "👥" },
    busy: { label: "Short on time", icon: "⏱️" },
  },
};

export const uiLang = (p: Pick<Profile, "language">): "de" | "en" => (/^en\b/i.test(p.language) ? "en" : "de");

export const situationLabel = (s: Situation, lang: "de" | "en" = "de") => LABELS[lang][s];
