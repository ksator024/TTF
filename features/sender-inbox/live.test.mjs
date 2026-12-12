import test from "node:test";
import assert from "node:assert/strict";
import { mockSender, mockProfiles } from "../../core/mocks/profiles.ts";
import { mockIntent, mockIntentChoice, mockIntentInfo } from "../../core/mocks/intents.ts";
import { isFatalSpeechError, shouldShowSummary, summarize, voiceRequestPayload } from "./summary.ts";

test("one pending row per distinct recipient, before the first reply", () => {
  const intent = { ...mockIntent, recipientIds: [...mockIntent.recipientIds, mockIntent.recipientIds[0]] };
  const result = summarize(intent, [], mockProfiles, mockSender);
  assert.equal(result.rows.length, 3);
  assert.equal(result.pending, 3);
  assert.match(result.headline, /0\/3 zugesagt/);
});

async function respond(intent, fromId, text, action) {
  const { pathToFileURL } = await import("node:url");
  const base = process.env.TTF_REPLY_DIR;
  const url = base ? pathToFileURL(base + "/feature.ts") : new URL("../reply-intent/feature.ts", import.meta.url);
  const { feature } = await import(url.href);
  const original = { text, medium: action ? "button" : "text" };
  const request = new Request("http://localhost/api/f/reply-intent", {
    method: "POST", body: JSON.stringify({ intent, fromId, original, ...action }),
  });
  const result = await feature.api.POST(request, { path: [] });
  assert.equal(result.status, 200);
  assert.equal(result.headers.get("x-reply-source"), action ? "adapter" : "deepseek");
  return result.json();
}

test("changes replace votes even with duplicate or late events, unrelated replies stay out", async () => {
  const [first, second] = mockIntent.recipientIds;
  const yes = await respond(mockIntent, first, "Ja", { answer: "yes" });
  const no = await respond(mockIntent, first, "Nein", { answer: "no" });
  const other = await respond({ ...mockIntent, id: crypto.randomUUID() }, second, "Ja", { answer: "yes" });
  yes.createdAt = "2026-12-10T12:30:00+01:00";
  no.createdAt = "2026-12-10T11:31:00Z";
  const current = summarize(mockIntent, [no, other, yes, yes], mockProfiles, mockSender);
  assert.equal(current.rows[0].reply.id, no.id);
  assert.equal(current.pending, 2);
  assert.match(current.headline, /0\/3 zugesagt.*1 Absage/);
});

test("live: two agreements and an English alternative become one sender update", async () => {
  const [a, b, c] = mockIntent.recipientIds;
  const replies = [
    await respond(mockIntent, a, "Ja", {answer: "yes"}),
    await respond(mockIntent, b, "passt"),
    await respond(mockIntent, c, "can't, Friday?"),
  ];
  const result = summarize(mockIntent, replies, mockProfiles, mockSender);
  assert.equal(result.pending, 0);
  assert.match(result.headline, /2\/3 zugesagt/);
  assert.ok(result.headline.includes(mockProfiles.find(p => p.id === c).name));
  assert.match(result.headline, /schlägt .*freitag.* vor/i);
});

test("choice tallies use option IDs even if a translated button is pressed", async () => {
  const intent = mockIntentChoice;
  const option = intent.options[2];
  const vote = await respond(intent, intent.recipientIds[0], "Cafeteria", {answer:"choice",optionId:option.id});
  const result = summarize(intent, [vote], mockProfiles, {...mockSender, language:"en-GB"});
  assert.match(result.headline, /1\/2 voted/);
  assert.ok(result.headline.includes(option.label + " (1)"));
  assert.equal(result.pending, 1);
});

test("information has no outstanding votes", () => {
  const result = summarize(mockIntentInfo, [], mockProfiles, mockSender);
  assert.equal(result.pending, 0);
  assert.equal(result.headline, "Keine Rückmeldungen");
});

test("unknown choice optionId stays consistent between votes and pending", () => {
  const staleReply = {
    id: "r-stale",
    intentId: mockIntentChoice.id,
    fromId: mockIntentChoice.recipientIds[0],
    answer: "choice",
    optionId: "deleted-option",
    original: { text: "Andere Option", medium: "button" },
    createdAt: "2026-12-12T12:00:00Z",
  };
  const result = summarize(mockIntentChoice, [staleReply], mockProfiles, mockSender);
  assert.equal(result.pending, 1);
  assert.match(result.headline, /1\/2 abgestimmt/);
  assert.match(result.headline, /Sonstige \(1\)/);
});

test("shouldShowSummary shows translated and info replies even for short-verbosity senders", () => {
  const davidInfo = {
    id: "r-info-en",
    intentId: mockIntentInfo.id,
    fromId: mockIntent.recipientIds[2],
    answer: "info",
    summary: "Fragt, ob seit Freitag alles bereitgestellt wurde.",
    original: { text: "Did you deploy everything since Friday?", medium: "text", language: "en" },
    createdAt: "2026-12-12T12:53:44Z",
  };
  assert.equal(shouldShowSummary(davidInfo, mockSender, false), true);
  assert.equal(shouldShowSummary(davidInfo, mockSender, true), true);

  const translatedYes = { ...davidInfo, answer: "yes", summary: "Stimmt zu." };
  assert.equal(shouldShowSummary(translatedYes, mockSender, false), true);

  const germanYes = { ...translatedYes, original: { text: "passt", medium: "text", language: "de" } };
  assert.equal(shouldShowSummary(germanYes, mockSender, false), false);
  assert.equal(shouldShowSummary(germanYes, { ...mockSender, verbosity: "long" }, false), true);
});

test("isFatalSpeechError ignores canceled and interrupted utterances", () => {
  assert.equal(isFatalSpeechError("canceled"), false);
  assert.equal(isFatalSpeechError("interrupted"), false);
  assert.equal(isFatalSpeechError("synthesis-failed"), true);
  assert.equal(isFatalSpeechError("not-allowed"), true);
  assert.equal(isFatalSpeechError(undefined), true);
});

test("voiceRequestPayload trims text, passes language, and includes optional voiceId and senderName", () => {
  assert.deepEqual(
    voiceRequestPayload("  Hallo Team  ", { name: "Anna", language: "de-AT", voiceId: "EXAVITQu4vr4xnSDxMaL" }),
    { text: "Hallo Team", language: "de-AT", voiceId: "EXAVITQu4vr4xnSDxMaL", senderName: "Anna" },
  );
  assert.deepEqual(
    voiceRequestPayload("Status update", { name: "David", language: "en-GB" }),
    { text: "Status update", language: "en-GB", senderName: "David" },
  );
  assert.deepEqual(
    voiceRequestPayload("Kurzinfo", { language: "de" }),
    { text: "Kurzinfo", language: "de" },
  );
});
