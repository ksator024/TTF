import { mockIntent, mockIntentChoice, mockIntentInfo } from "../../core/mocks/intents.ts";
import { mockProfileVisual, mockProfileDriving, mockProfileEnglish } from "../../core/mocks/profiles.ts";

export const profiles = [mockProfileVisual, mockProfileDriving, mockProfileEnglish,
  { ...mockProfileDriving, situation: "meeting" }];

function example(id, topic, text, fields = {}) {
  return {
    ...mockIntentInfo, id, topic, summary: text, original: { medium: "text", language: "de", text },
    recipientIds: mockIntent.recipientIds, ...fields,
  };
}

export const scenarios = [
  { title: "Projektmeeting", intent: mockIntent, profiles },
  { title: "Mittagessen", profiles: [mockProfileEnglish], intent: mockIntentChoice },
  { title: "Unsichere Zusage", profiles: [mockProfileEnglish],
    intent: example("maybe", "Update", "Vielleicht schaffen wir das Update bis Freitag, aber das ist keine Zusage.",
      { emotion: { label: "unsicher", intensity: 0.5 } }) },
  { title: "Absage", profiles: [mockProfileDriving],
    intent: example("cancel", "Workshop", "Der Workshop am Montag fällt aus. Bitte kommt nicht ins Büro.",
      { summary: "Der Workshop am Montag ist abgesagt. Bitte nicht ins Büro kommen.",
        emotion: { label: "dringend", intensity: 0.8 } }) },
  { title: "Sommerzeit", profiles: [mockProfileVisual],
    intent: example("summer", "Teamrunde", "Passt dir Dienstag um 09:30 in Raum 4? Bitte bis Montag um 17:00 antworten.",
      { kind: "yes_no", summary: "Passt dir Dienstag um 09:30 die Teamrunde in Raum 4?",
        context: [{ label: "Ort", value: "Raum 4" }], deadline: "2027-07-12T15:00:00Z" }) },
  { title: "Zwei Uhrzeiten", profiles: [mockProfileEnglish],
    intent: example("times", "Abfahrt", "Welche Abfahrt passt dir besser, 08:30 oder 14:00?",
      { kind: "choice", summary: "Welche Abfahrt passt dir besser?",
        options: [{ id: "early", label: "08:30" }, { id: "late", label: "14:00" }] }) },
  { title: "Französisch", profiles: [{ ...mockProfileEnglish, language: "fr", situation: "meeting" }],
    intent: example("fr", "Präsentation", "Kannst du die Präsentation am Mittwoch um 11:00 übernehmen? Bitte bis Dienstag 16:00 antworten.",
      { kind: "yes_no", summary: "Kannst du die Präsentation am Mittwoch um 11:00 übernehmen?",
        deadline: "2026-12-15T16:00:00+01:00" }) },
];
