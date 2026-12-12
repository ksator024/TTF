import test from "node:test";
import assert from "node:assert/strict";
import { feature } from "./feature.ts";
import { scenarios } from "./scenarios.mjs";
import { mockProfileVisual, mockProfileDriving, mockProfileEnglish } from "../../core/mocks/profiles.ts";
import { mockIntent } from "../../core/mocks/intents.ts";

if (!process.env.DEEPSEEK_API_KEY?.trim()) throw Error("DEEPSEEK_API_KEY für Live-Tests fehlt");
for (const {title, intent, profiles} of scenarios) {
  for (const profile of profiles) {
    test(`live through feature API: ${title} / ${profile.situation} / ${profile.language}`, async () => {
      const req = new Request("http://localhost/api/f/render-message", {
        method:"POST", body:JSON.stringify({intent,profile}),
      });
      const response = await feature.api.POST(req, {path:[]});
      assert.equal(response.status, 200);
      const r = await response.json();
      assert.equal(r.isFallback, undefined);
      assert.equal(r.profileId,profile.id);
      assert.equal(r.language,profile.language);
      assert.deepEqual(r.tone,intent.emotion);
      assert.equal(r.actions.length, intent.kind === "info" ? 0 : intent.options?.length ?? 2);
      if (intent.id === "i-meeting") {
        assert.match(r.text,/15:00/);
        assert.equal(r.text.match(/10:00/g).length,1);
        assert.match(r.text,/(Room|Raum) 2/i);
      }
      if (intent.id === "i-lunch") assert.match(r.text,/12:30/);
      if (intent.id === "maybe") {
        assert.match(r.text,/friday/i);
        assert.match(r.text,/might|may|perhaps|maybe|possibly|could|uncertain/i);
      }
      if (intent.id === "cancel") assert.match(r.text,/abgesagt|fällt.*aus|entfällt/i);
      if (intent.id === "summer") assert.match(r.text,/17:00/);
      if (intent.id === "times") assert.deepEqual(r.actions.map(a=>a.optionId),["early","late"]);
      if (intent.id === "fr") assert.deepEqual(r.actions.map(a=>a.label),["Oui","Non"]);
    });
  }
}
test("unknown API subpaths do not trigger inference", async () => {
  const r = await feature.api.POST(new Request("http://localhost"), {path:["unknown"]});
  assert.equal(r.status,404);
});

test("live: multi-question lake weekend renders without fallback for visual, voice, and English chat", async () => {
  const lakeIntent = {
    ...mockIntent,
    id: "i-lake-multi",
    kind: "yes_no",
    topic: "Wochenende am See",
    summary: "Bitte gib Rückmeldung zu unserem Wochenende am See.",
    deadline: undefined,
    context: [
      { label: "Start", value: "Freitag ab 14:00 Zeit?" },
      { label: "Abholung", value: "Abholen, falls Auto in Werkstatt?" },
      { label: "Übernachtung", value: "2 Nächte mit anderen geklärt?" },
      { label: "Kosten", value: "Campingplatz gleichmäßig teilen?" },
      { label: "Grill", value: "Grill + genug Gas mitnehmen?" },
      { label: "Getränke", value: "Getränke übernehmen? (A macht Einkauf)" },
      { label: "Wetter", value: "Bei schlechtem Wetter trotzdem / überdachte Alternative?" },
      { label: "Abreise", value: "Sonntag 11:00 abreisen? (Sonntag spätestens 16:00 zu Hause)" },
    ],
    emotion: { label: "locker", intensity: 0.3 },
    original: { text: "Wochenende am See Planung", medium: "text", language: "de" },
  };
  for (const profile of [mockProfileVisual, mockProfileDriving, mockProfileEnglish]) {
    const req = new Request("http://localhost/api/f/render-message", {
      method: "POST",
      body: JSON.stringify({ intent: lakeIntent, profile }),
    });
    const response = await feature.api.POST(req, { path: [] });
    assert.equal(response.status, 200);
    const r = await response.json();
    assert.equal(r.isFallback, undefined, `Unerwarteter Fallback für ${profile.id}: ${r.text}`);
    assert.match(r.text, /14:00/);
    assert.match(r.text, /11:00/);
    assert.match(r.text, /16:00/);
    if (profile.id === mockProfileEnglish.id) {
      assert.match(r.text, /friday/i);
      assert.match(r.text, /sunday/i);
      assert.doesNotMatch(r.text, /\b(freitag|sonntag|abholung|getränke|werkstatt|übernachtung)\b/i);
    }
    if (profile.id === mockProfileDriving.id) {
      assert.ok(r.text.length <= 800, `Sprachausgabe zu lang für ElevenLabs (${r.text.length} > 800): ${r.text}`);
    }
    console.log(`LAKE_RENDER[${profile.id}/${r.medium} len=${r.text.length}]:`, r.text);
  }
});

test("live: real 9-item lake intent translates to English for David and stays <= 800 chars for Carla", async () => {
  const realLakeIntent = {
    ...mockIntent,
    id: "i-lake-real-9",
    kind: "yes_no",
    topic: "Wochenende am See",
    summary: "Kannst du mir die offenen Punkte zum Wochenende am See beantworten und am Freitag ab 14:00 mitkommen?",
    deadline: undefined,
    context: [
      { label: "Zeit", value: "Freitag ab 14:00" },
      { label: "Abholung", value: "Mich von zu Hause abholen, falls mein Auto noch in der Werkstatt ist?" },
      { label: "Übernachtung", value: "Mit den anderen über die Übernachtung gesprochen und alle mit 2 Nächten einverstanden?" },
      { label: "Kosten", value: "Campingplatzkosten gleichmäßig auf alle aufteilen?" },
      { label: "Grill", value: "Grill mitnehmen und genügend Gas vorhanden?" },
      { label: "Getränke", value: "Getränke übernehmen, wenn ich den restlichen Einkauf übernehme?" },
      { label: "Wetter", value: "Auch bei schlechterem Wetter als vorhergesagt mitkommen?" },
      { label: "Alternative", value: "Vorsichtshalber nach einer überdachten Alternative suchen?" },
      { label: "Rückkehr", value: "Sonntag spätestens 16:00 zu Hause, Abreise bereits um 11:00 machbar?" },
    ],
    emotion: { label: "locker", intensity: 0.3 },
    original: { text: "Wochenende am See", medium: "text", language: "de" },
  };
  for (const profile of [mockProfileEnglish, mockProfileDriving]) {
    const req = new Request("http://localhost/api/f/render-message", {
      method: "POST",
      body: JSON.stringify({ intent: realLakeIntent, profile, situation: profile.situation }),
    });
    const response = await feature.api.POST(req, { path: [] });
    assert.equal(response.status, 200);
    const r = await response.json();
    assert.equal(r.isFallback, undefined, `Unerwarteter Fallback für ${profile.id}: ${r.text}`);
    assert.match(r.text, /14:00/);
    assert.match(r.text, /11:00/);
    assert.match(r.text, /16:00/);
    if (profile.id === mockProfileEnglish.id) {
      assert.match(r.text, /friday/i);
      assert.match(r.text, /sunday/i);
      assert.doesNotMatch(r.text, /\b(freitag|sonntag|abholung|getränke|werkstatt|übernachtung)\b/i);
    }
    if (profile.id === mockProfileDriving.id) {
      assert.ok(r.text.length <= 800, `Sprachausgabe zu lang für ElevenLabs (${r.text.length} > 800): ${r.text}`);
    }
    console.log(`REAL9_RENDER[${profile.id}/${r.medium} len=${r.text.length}]:`, r.text);
  }
});

test("live: meeting punchline (button mode) on 9-item lake intent stays compact without fallback", async () => {
  const realLakeIntent = {
    ...mockIntent,
    id: "i-lake-meeting-btn",
    kind: "yes_no",
    topic: "Wochenende am See",
    summary: "Kannst du mir die offenen Punkte zum Wochenende am See beantworten und am Freitag ab 14:00 mitkommen?",
    deadline: undefined,
    context: [
      { label: "Zeit", value: "Freitag ab 14:00" },
      { label: "Abholung", value: "Mich von zu Hause abholen, falls mein Auto noch in der Werkstatt ist?" },
      { label: "Übernachtung", value: "Mit den anderen über die Übernachtung gesprochen und alle mit 2 Nächten einverstanden?" },
      { label: "Kosten", value: "Campingplatzkosten gleichmäßig auf alle aufteilen?" },
      { label: "Grill", value: "Grill mitnehmen und genügend Gas vorhanden?" },
      { label: "Getränke", value: "Getränke übernehmen, wenn ich den restlichen Einkauf übernehme?" },
      { label: "Wetter", value: "Auch bei schlechterem Wetter als vorhergesagt mitkommen?" },
      { label: "Alternative", value: "Vorsichtshalber nach einer überdachten Alternative suchen?" },
      { label: "Rückkehr", value: "Sonntag spätestens 16:00 zu Hause, Abreise bereits um 11:00 machbar?" },
    ],
    emotion: { label: "locker", intensity: 0.3 },
    original: { text: "Wochenende am See", medium: "text", language: "de" },
  };
  const meetingCarla = { ...mockProfileDriving, situation: "meeting" };
  const response = await feature.api.POST(new Request("http://localhost/api/f/render-message", {
    method: "POST",
    body: JSON.stringify({ intent: realLakeIntent, profile: meetingCarla, situation: "meeting" }),
  }), { path: [] });
  assert.equal(response.status, 200);
  const r = await response.json();
  assert.equal(r.isFallback, undefined, `Fallback im Meeting-Modus: ${r.text}`);
  assert.equal(r.medium, "button");
  assert.match(r.text, /14:00/);
  assert.match(r.text, /11:00/);
  assert.match(r.text, /16:00/);
  assert.ok(r.text.length <= 450, `Meeting-Modus zu lang (${r.text.length}): ${r.text}`);
  assert.deepEqual(r.actions.map(a => a.label), ["Ja", "Nein"]);
});

test("live: EN to DE translation across visual, speech and chat profiles", async () => {
  const enIntent = {
    ...mockIntent,
    id: "i-en-to-de",
    kind: "yes_no",
    language: "en",
    topic: "Product Demo",
    summary: "Can we move the product demo to Thursday at 14:30 in Room 5?",
    deadline: "2026-12-17T10:00:00Z",
    context: [
      { label: "When", value: "Thursday 14:30" },
      { label: "Where", value: "Room 5" },
    ],
    emotion: { label: "friendly, slightly urgent", intensity: 0.5 },
    original: { text: "Can we move the product demo to Thursday at 14:30 in Room 5? Reply by 11:00.", medium: "text", language: "en" },
  };
  const deChat = { ...mockProfileEnglish, id: "p-de-chat", language: "de" };
  for (const profile of [mockProfileVisual, mockProfileDriving, deChat]) {
    const response = await feature.api.POST(new Request("http://localhost/api/f/render-message", {
      method: "POST",
      body: JSON.stringify({ intent: enIntent, profile }),
    }), { path: [] });
    assert.equal(response.status, 200);
    const r = await response.json();
    assert.equal(r.isFallback, undefined, `EN->DE Fallback für ${profile.id}: ${r.text}`);
    assert.equal(r.language, "de");
    assert.match(r.text, /donnerstag/i);
    assert.doesNotMatch(r.text, /\bthursday\b/i);
    assert.match(r.text, /14:30/);
    assert.match(r.text, /11:00/);
  }
});

test("live: Spanish rendering with translated actions and no German weekdays", async () => {
  const esProfile = { ...mockProfileEnglish, id: "p-es", language: "es", situation: "default" };
  const response = await feature.api.POST(new Request("http://localhost/api/f/render-message", {
    method: "POST",
    body: JSON.stringify({ intent: mockIntent, profile: esProfile }),
  }), { path: [] });
  assert.equal(response.status, 200);
  const r = await response.json();
  assert.equal(r.isFallback, undefined, `DE->ES Fallback: ${r.text}`);
  assert.equal(r.language, "es");
  assert.doesNotMatch(r.text, /\bdonnerstag\b/i);
  assert.match(r.text, /10:00/);
  assert.match(r.text, /15:00/);
  assert.notDeepEqual(r.actions.map(a => a.label), ["Ja", "Nein"]);
});

test("live: prices, decimals, percentage and negative temp DE to EN", async () => {
  const priceIntent = {
    ...mockIntent,
    id: "i-price",
    kind: "yes_no",
    topic: "Hotel",
    summary: "Wollt ihr das Hotel für 89,50 Euro pro Nacht mit 15% Rabatt bei -3 Grad buchen?",
    deadline: undefined,
    context: [
      { label: "Preis", value: "89,50 Euro" },
      { label: "Rabatt", value: "15%" },
      { label: "Wetter", value: "-3 Grad" },
    ],
    emotion: { label: "neutral", intensity: 0.2 },
    original: { text: "Hotel 89,50 Euro, 15% Rabatt, -3 Grad. Buchen?", medium: "text", language: "de" },
  };
  const response = await feature.api.POST(new Request("http://localhost/api/f/render-message", {
    method: "POST",
    body: JSON.stringify({ intent: priceIntent, profile: mockProfileEnglish }),
  }), { path: [] });
  assert.equal(response.status, 200);
  const r = await response.json();
  assert.equal(r.isFallback, undefined, `Preis-Intent Fallback: ${r.text}`);
  assert.match(r.text, /89[.,]50/);
  assert.match(r.text, /15\s*%/);
  assert.match(r.text, /-3|−3/);
});

test("live: urgent emergency renders cleanly in EN and DE speech", async () => {
  const urgentIntent = {
    ...mockIntent,
    id: "i-urgent",
    kind: "yes_no",
    topic: "Server-Ausfall",
    summary: "Der Server ist ausgefallen und die Kunden-Demo startet in 20 Minuten. Kannst du sofort helfen?",
    deadline: undefined,
    context: [{ label: "Demo", value: "in 20 Minuten" }],
    emotion: { label: "dringend, alarmiert", intensity: 0.9 },
    original: { text: "ACHTUNG Server down, Demo in 20 Minuten! Kann jemand sofort helfen?!", medium: "text", language: "de" },
  };
  for (const profile of [mockProfileEnglish, mockProfileDriving]) {
    const response = await feature.api.POST(new Request("http://localhost/api/f/render-message", {
      method: "POST",
      body: JSON.stringify({ intent: urgentIntent, profile }),
    }), { path: [] });
    assert.equal(response.status, 200);
    const r = await response.json();
    assert.equal(r.isFallback, undefined, `Notfall Fallback für ${profile.id}: ${r.text}`);
    assert.match(r.text, /20/);
    assert.equal(r.tone.intensity, 0.9);
  }
});
