import type { Intent } from "@/core/contract";
import { mockProfileDriving, mockProfileEnglish, mockProfileVisual, mockSender } from "./profiles";

/** Happy Path: Ja/Nein-Frage zum Projektmeeting. */
export const mockIntent: Intent = {
  id: "i-meeting",
  kind: "yes_no",
  topic: "Projektmeeting",
  summary: "Passt dir Donnerstag 10:00 fürs Projektmeeting?",
  deadline: "2026-12-17T15:00:00+01:00",
  context: [
    { label: "Wann", value: "Do 10:00", icon: "🕙" },
    { label: "Wo", value: "Raum 2", icon: "📍" },
  ],
  emotion: { label: "locker, etwas eilig", intensity: 0.4 },
  original: {
    text: "äh, schau mal ob Do zehn passt fürs Projektmeeting, Raum 2, sag bis drei Bescheid",
    audioUrl: "/mock/anna-meeting.webm",
    medium: "speech",
    language: "de",
  },
  language: "de",
  senderId: mockSender.id,
  recipientIds: [mockProfileVisual.id, mockProfileDriving.id, mockProfileEnglish.id],
  createdAt: "2026-12-12T11:00:00+01:00",
};

export const mockIntentChoice: Intent = {
  id: "i-lunch",
  kind: "choice",
  topic: "Mittagessen",
  summary: "Wohin gehen wir mittags?",
  context: [{ label: "Wann", value: "12:30", icon: "🕧" }],
  options: [
    { id: "o-pizza", label: "Pizza" },
    { id: "o-sushi", label: "Sushi" },
    { id: "o-kantine", label: "Kantine" },
  ],
  emotion: { label: "hungrig, gut gelaunt", intensity: 0.6 },
  original: { text: "Mittag: Pizza, Sushi oder Kantine?", medium: "text", language: "de" },
  language: "de",
  senderId: mockSender.id,
  recipientIds: [mockProfileVisual.id, mockProfileEnglish.id],
  createdAt: "2026-12-12T11:05:00+01:00",
};

export const mockIntentInfo: Intent = {
  id: "i-info",
  kind: "info",
  topic: "Präsentation",
  summary: "Die Folien liegen im Team-Ordner.",
  context: [],
  emotion: { label: "sachlich", intensity: 0.1 },
  original: { text: "Folien sind im Team-Ordner", medium: "text", language: "de" },
  language: "de",
  senderId: mockSender.id,
  recipientIds: [mockProfileEnglish.id],
  createdAt: "2026-12-12T11:10:00+01:00",
};

export const mockIntents: Intent[] = [mockIntent, mockIntentChoice, mockIntentInfo];
