import type { RenderAction, Rendering } from "@/core/contract";
import { mockIntent } from "./intents";
import { mockProfileDriving, mockProfileEnglish, mockProfileVisual } from "./profiles";

const yesNo: RenderAction[] = [
  { id: "a-yes", label: "Ja", answer: "yes" },
  { id: "a-no", label: "Nein", answer: "no" },
];

/** Gleicher Intent → 3 Profile → 3 Darstellungen. */
export const mockRenderings: Rendering[] = [
  {
    intentId: mockIntent.id,
    profileId: mockProfileVisual.id,
    text: "Projektmeeting · Do 10:00 · Raum 2 – passt?",
    language: "de",
    length: "short",
    medium: "visual",
    adapterId: "output-visual",
    actions: yesNo,
    tone: mockIntent.emotion,
  },
  {
    intentId: mockIntent.id,
    profileId: mockProfileDriving.id,
    text: "Anna fragt, ob dir Donnerstag um zehn fürs Projektmeeting in Raum 2 passt. Sag bis drei Bescheid.",
    language: "de",
    length: "short",
    medium: "speech",
    adapterId: "output-voice",
    actions: yesNo,
    tone: mockIntent.emotion,
  },
  {
    intentId: mockIntent.id,
    profileId: mockProfileEnglish.id,
    text:
      "Hi David, Anna is asking whether Thursday at 10:00 works for you for the project meeting in Room 2. " +
      "Please let her know by 3 pm today.",
    language: "en",
    length: "long",
    medium: "text",
    adapterId: "output-chat",
    actions: [
      { id: "a-yes", label: "Yes", answer: "yes" },
      { id: "a-no", label: "No", answer: "no" },
    ],
    tone: mockIntent.emotion,
  },
];
