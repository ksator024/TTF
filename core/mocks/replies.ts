import type { ReplyIntent } from "@/core/contract";
import { mockIntent } from "./intents";
import { mockProfileDriving, mockProfileEnglish, mockProfileVisual } from "./profiles";

/** Happy Path Schritt 4: 2 Zusagen, 1 Absage mit Gegenvorschlag. */
export const mockReplies: ReplyIntent[] = [
  {
    id: "r-ben",
    intentId: mockIntent.id,
    fromId: mockProfileVisual.id,
    answer: "yes",
    summary: "sagt zu",
    original: { text: "👍", medium: "gesture" },
    createdAt: "2026-12-12T11:01:00+01:00",
  },
  {
    id: "r-carla",
    intentId: mockIntent.id,
    fromId: mockProfileDriving.id,
    answer: "yes",
    summary: "sagt zu",
    emotion: { label: "entspannt", intensity: 0.2 },
    original: { text: "passt", medium: "speech", language: "de" },
    createdAt: "2026-12-12T11:02:00+01:00",
  },
  {
    id: "r-david",
    intentId: mockIntent.id,
    fromId: mockProfileEnglish.id,
    answer: "counter",
    counterProposal: "Freitag",
    summary: "schlägt Fr vor",
    original: { text: "can't, Friday?", medium: "text", language: "en" },
    createdAt: "2026-12-12T11:03:00+01:00",
  },
];

export const mockReply: ReplyIntent = mockReplies[0];
