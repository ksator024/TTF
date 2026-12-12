import test from "node:test";
import assert from "node:assert/strict";
import { mockIntent } from "../../core/mocks/intents.ts";
import { mockProfileEnglish } from "../../core/mocks/profiles.ts";
import { POST } from "./route.ts";
import { validDeadline, distinct, sameNumbers, consistent } from "./checks.ts";

function send(body) {
  return POST(new Request("http://localhost/api/f/render-message", { method:"POST", body }));
}

for (const [reason, patch] of [
  ["impossible date", { deadline: "2026-02-31T12:00:00Z" }],
  ["missing offset", { deadline: "2026-10-25T02:30:00" }],
  ["ambiguous date", { deadline: "12/04/26" }],
  ["non-language original", { original: { ...mockIntent.original, language: 42 } }],
  ["ambiguous labels", { kind: "choice", options: [{ id: "x", label: "Mo" }, { id: "y", label: " mo " }] }],
  ["invalid options",{ kind:"choice",options:[] }],
  ["missing summary",{summary:" "}],
  ["malformed context",{context:[null]}],
  ["invalid emotion",{emotion:{label:"test",intensity:1.05}}],
]) {
  test("invalid input: " + reason, async () => {
    const response = await send(JSON.stringify({intent:{...mockIntent,...patch},profile:mockProfileEnglish}));
    assert.equal(response.status,400);
  });
}

test("translations keep the speaker even when the summary describes them indirectly", () => {
  const intent = {
    ...mockIntent, kind: "info", topic: "Vorfreude", summary: "Die Person freut sich schon richtig.",
    context: [], language: "de", original: { text: "Nice dann freuhe ich mich schon richtig.", medium: "text" },
  };
  assert.ok(!consistent(intent, "The person is really looking forward to it.", "en"));
  assert.ok(consistent(intent, "Nice, I'm really looking forward to it!", "en"));
  const group = { ...intent, original: { ...intent.original, text: "Wir freuen uns schon richtig." } };
  assert.ok(!consistent(group, "The sender is really looking forward to it.", "en-US"));
  assert.ok(consistent(group, "We're really looking forward to it.", "en-US"));
  const other = { ...intent, original: { ...intent.original, text: "Die Person freut sich schon richtig." } };
  assert.ok(consistent(other, "The person is really looking forward to it.", "en"));
  const reverse = { ...intent, language: "en", original: { ...intent.original, text: "I'm really looking forward to it." } };
  assert.ok(!consistent(reverse, "Die Person freut sich schon richtig.", "de"));
  assert.ok(consistent(reverse, "Ich freue mich schon richtig.", "de"));
});

test("bad JSON and oversized requests", async () => {
  assert.equal((await send("{")).status,400);
  assert.equal((await send("x".repeat(24001))).status,413);
});

test("date, number and selection validation",()=>{
  assert.ok(validDeadline("2028-02-29T04:30:00+01:00"));
  assert.ok(!validDeadline("2026-12-01T04:30:00+15:30"));
  assert.ok(!distinct(["Mo"," mo "]));
  assert.ok(sameNumbers("12,50","12.50"));
  assert.ok(!sameNumbers("12,50","50.12"));
  assert.ok(!sameNumbers("10:00","10:30"));
  assert.ok(sameNumbers("9:00","09:00"));
  assert.ok(sameNumbers("15 Uhr","15:00"));
  assert.ok(sameNumbers("10:00","10:00 Uhr"));
  assert.ok(sameNumbers("9 Uhr","09:00 Uhr"));
  assert.ok(sameNumbers("10-11","10 bis 11"));
  assert.ok(sameNumbers("zwei Nächte","2 nights"));
  assert.ok(sameNumbers("drei Tage","3 days"));
  assert.ok(sameNumbers("-5°C","−5 °C"));
  assert.ok(!sameNumbers("-5°C","5 °C"));
  // Japanese/CJK scripts have no spaces between words and numbers (e.g. 木曜日の10:00, 10時00分, 会議室2).
  assert.ok(sameNumbers("Donnerstag 10:00 Raum 2", "木曜日の10:00に会議室2でプロジェクトミーティングは大丈夫ですか？"));
  assert.ok(sameNumbers("Donnerstag 10:00 Raum 2", "木曜日の10時00分で大丈夫ですか。場所は会議室2です。"));
  assert.ok(sameNumbers("Donnerstag 10:00 Raum 2", "木曜日の10時に会議室2で大丈夫ですか？"));
  assert.ok(sameNumbers("15:00", "15h00"));
  assert.ok(sameNumbers("89,50 Euro, 15% Rabatt, -3 Grad", "ホテルは89.50ユーロ、15%割引、気温-3℃です。"));
  assert.ok(!sameNumbers("Donnerstag 10:00 Raum 2", "木曜日の10:30に会議室2で大丈夫ですか？"));
  assert.ok(!sameNumbers("10:00", "10時間かかります"));
  assert.ok(consistent(mockIntent, "木曜日の10時00分で大丈夫ですか。場所は会議室2です。", "ja"));
  assert.ok(consistent({ ...mockIntent, topic: "Meeting", summary: "Kein Meeting morgen.", context: [] }, "Tomorrow's meeting is cancelled.", "en"));
  assert.ok(!consistent({ ...mockIntent, topic: "Meeting", summary: "Kein Meeting morgen.", context: [] }, "Tomorrow's meeting is on.", "en"));
  const multiIntent = {
    ...mockIntent,
    topic: "Wochenende am See",
    summary: "Bitte gib Rückmeldung zum Wochenende am See.",
    context: [
      { label: "Start", value: "Freitag ab 14:00 Zeit?" },
      { label: "Abholung", value: "Abholen, falls Auto in Werkstatt?" },
      { label: "Übernachtung", value: "2 Nächte mit allen geklärt?" },
      { label: "Abreise", value: "Sonntag bereits um 11:00 abreisen? (Sonntag spätestens 16:00 zu Hause)" },
    ],
  };
  assert.ok(consistent(
    multiIntent,
    "Can you share an update on the lake weekend? Free Friday from 14:00, pick me up if my car isn't ready, 2 nights agreed, leave Sunday at 11:00 to be back Sunday by 16:00.",
    "en",
  ));
  assert.ok(!consistent(
    multiIntent,
    "Hey, kannst du mir die offenen Punkte zum Wochenende am See beantworten und am Freitag ab 14:00 mitkommen? 2 Nächte, Sonntag spätestens 16:00, Abreise 11:00.",
    "en",
  ));
  assert.ok(!consistent(
    { ...mockIntent, language: "en", topic: "Meeting", summary: "Can we meet on Friday at 14:00?", context: [] },
    "Can we meet on Friday at 14:00? Please let me know.",
    "de",
  ));
  assert.ok(!consistent(multiIntent, "Lake weekend is cancelled: Friday 14:00, 2 nights, Sunday 11:00 and 16:00.", "en"));
});

test("large local data:audio URL is not rejected as 413", async () => {
  const audioUrl = "data:audio/webm;base64," + "A".repeat(30000);
  const intent = { ...mockIntent, original: { ...mockIntent.original, audioUrl } };
  // Missing profile triggers 400 only AFTER passing the 413 size check (no env mutation, no LLM call).
  const response = await send(JSON.stringify({ intent, profile: null }));
  assert.equal(response.status, 400);
});

test("live: Japanese button-mode info W-question has no actions and no はい/いいえ suffix", async () => {
  if (!process.env.DEEPSEEK_API_KEY?.trim()) return;
  const intent = {
    ...mockIntent,
    id: "i-w-question-ja",
    kind: "info",
    topic: "Kündigungspapiere",
    summary: "Warum liegen die Kündigungspapiere noch nicht auf meinem Tisch?",
    language: "de",
    context: [],
    deadline: undefined,
  };
  const profile = { ...mockProfileEnglish, id: "p-ja-meeting", name: "Aiko", language: "ja", situation: "meeting" };
  const response = await send(JSON.stringify({ intent, profile, situation: "meeting" }));
  assert.equal(response.status, 200);
  const rendering = await response.json();
  assert.notEqual(rendering.isFallback, true);
  assert.equal(rendering.medium, "button");
  assert.deepEqual(rendering.actions, []);
  assert.match(rendering.text, /[\u3040-\u30ff\u4e00-\u9faf]/);
  assert.doesNotMatch(rendering.text, /はい\s*\/\s*いいえ|yes\s*\/\s*no|ja\s*\/\s*nein/i);
  console.log("JA_INFO_BUTTON_TEXT:", rendering.text);
});

test("consistent handles CJK script checks and already-translated summaries without false fallback", () => {
  const jaWithDeSummary = {
    ...mockIntent,
    language: "ja",
    kind: "info",
    topic: "Kündigung",
    summary: "Warum muss ich kündigen?",
    context: [],
    original: { text: "なぜやめなければならないのか？", medium: "speech", language: "ja" },
  };
  assert.ok(consistent(jaWithDeSummary, "Warum muss ich kündigen?", "de"));
  assert.ok(!consistent(jaWithDeSummary, "なぜやめなければならないのか？", "de"));
  assert.ok(!consistent({ ...mockIntent, language: "de", summary: "Warum muss ich kündigen?", context: [] }, "Warum muss ich kündigen?", "ja"));
});

test("live: Japanese voice message translates to German speech without falling back to Original", async () => {
  if (!process.env.DEEPSEEK_API_KEY?.trim()) return;
  const tomDriving = { ...mockProfileEnglish, id: "m-tom", name: "Tom Weber", language: "de", needs: ["text"], verbosity: "short", situation: "driving" };

  // 1) Properly Japanese summary -> German speech
  const jaIntent = {
    ...mockIntent,
    id: "i-ja-voice-1",
    kind: "info",
    topic: "退職",
    summary: "なぜやめなければならないのか？",
    language: "ja",
    context: [],
    deadline: undefined,
    original: { text: "なぜやめなければならないのか？", medium: "speech", language: "ja" },
  };
  const r1 = await send(JSON.stringify({ intent: jaIntent, profile: tomDriving, situation: "driving" }));
  assert.equal(r1.status, 200);
  const d1 = await r1.json();
  assert.notEqual(d1.isFallback, true);
  assert.equal(d1.medium, "speech");
  assert.equal(d1.language, "de");
  assert.doesNotMatch(d1.text, /[\u3040-\u30ff]/);
  console.log("JA_TO_DE_SPEECH:", d1.text);

  // 2) Stored legacy intent with language: "ja" and already-German summary -> still German, no fallback
  const legacyIntent = { ...jaIntent, id: "i-ja-voice-2", topic: "Kündigung", summary: "Warum muss ich kündigen?" };
  const r2 = await send(JSON.stringify({ intent: legacyIntent, profile: tomDriving, situation: "driving" }));
  assert.equal(r2.status, 200);
  const d2 = await r2.json();
  assert.notEqual(d2.isFallback, true);
  assert.equal(d2.language, "de");
  assert.doesNotMatch(d2.text, /[\u3040-\u30ff]/);
});

test("sameNumbers and consistent handle thousands separators, percent spacing, spoken thousands, and Nothing/Kein", () => {
  assert.ok(sameNumbers("1,200 units, 5% off", "1.200 Stück, 5 % Rabatt"));
  assert.ok(sameNumbers("1,200 units, 5% off", "1200 Stück, 5 Prozent Rabatt"));
  assert.ok(sameNumbers("22,000 EUR", "22.000 €"));
  assert.ok(sameNumbers("22k", "22.000 €"));
  assert.ok(sameNumbers("2,000 instead of 1,200", "2000 statt 1.200"));
  assert.ok(consistent(
    {
      ...mockIntent,
      kind: "info",
      language: "en",
      topic: "Sensor housings",
      summary: "The sensor housings from Stuttgart passed TÜV. Delivery is Thursday, 1,200 units. Nothing to do, just FYI.",
      context: [{ label: "Delivery", value: "Thursday, 1,200 units" }],
    },
    "Die Sensorgehäuse aus Stuttgart haben den TÜV bestanden. Lieferung ist am Donnerstag mit 1.200 Stück. Kein Handlungsbedarf, nur zur Info.",
    "de",
  ));
});

test("live: situation busy (Demo Sport) renders visual card with Ja/Nein for Tom (needs text)", async () => {
  if (!process.env.DEEPSEEK_API_KEY?.trim()) return;
  const tomBusy = {
    ...mockProfileEnglish,
    id: "m-tom",
    name: "Tom Weber",
    language: "de",
    needs: ["text"],
    verbosity: "short",
    situation: "busy",
  };
  const intent = {
    ...mockIntent,
    id: "i-demo-sport-165",
    kind: "yes_no",
    topic: "Supplier discount",
    summary: "Supplier offers 5% off if we take 2,000 units instead of 1,200. Go for it?",
    language: "en",
    context: [
      { label: "Discount", value: "5% off" },
      { label: "Quantity", value: "2,000 units instead of 1,200" },
    ],
    deadline: undefined,
    original: {
      text: "Supplier offers 5% off if we take 2,000 units instead of 1,200. Go for it?",
      medium: "text",
      language: "en",
    },
  };
  const response = await send(JSON.stringify({ intent, profile: tomBusy, situation: "busy" }));
  assert.equal(response.status, 200);
  const rendering = await response.json();
  assert.notEqual(rendering.isFallback, true);
  assert.equal(rendering.medium, "visual");
  assert.equal(rendering.adapterId, "output-visual");
  assert.equal(rendering.length, "short");
  assert.equal(rendering.language, "de");
  assert.deepEqual(rendering.actions.map((a) => [a.answer, a.label]), [["yes", "Ja"], ["no", "Nein"]]);
  assert.match(rendering.text, /5\s*%|5\s+Prozent/i);
  assert.match(rendering.text, /2[.,]?000/);
  assert.match(rendering.text, /1[.,]?200/);
  console.log("DEMO_3_BUSY_VISUAL:", rendering.text);
});
