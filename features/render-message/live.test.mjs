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
    console.log(`LAKE_RENDER[${profile.id}/${r.medium}]:`, r.text);
  }
});
