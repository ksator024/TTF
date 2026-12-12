import type { Profile, Situation } from "@/core/contract";
import type { MIconName } from "@/features/messenger/icons";

/** Reihenfolge der Chips. */
export const SITUATIONS: Situation[] = ["default", "driving", "meeting", "busy"];

const LABELS: Record<Situation, { de: string; en: string; icon: MIconName }> = {
  default: { de: "Normal", en: "Normal", icon: "desk" },
  driving: { de: "Auto", en: "Driving", icon: "move" },
  meeting: { de: "Meeting", en: "Meeting", icon: "meeting" },
  busy: { de: "Sport", en: "Sport", icon: "busy" },
};

export const uiLang = (p: Pick<Profile, "language">): "de" | "en" => (/^en\b/i.test(p.language) ? "en" : "de");

export function situationLabel(s: Situation, lang: "de" | "en" = "de") {
  const entry = LABELS[s] ?? LABELS.default;
  return { label: entry[lang], icon: entry.icon };
}
