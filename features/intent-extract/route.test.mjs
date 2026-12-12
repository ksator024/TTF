import test from "node:test";
import assert from "node:assert/strict";
import { feature } from "./feature.ts";

if (!process.env.DEEPSEEK_API_KEY?.trim()) throw Error("DEEPSEEK_API_KEY für Live-Tests fehlt");

const participants = { senderId: "p1", recipientIds: ["p2", "p3"] };
function post(body) {
  const request = new Request("http://localhost/api/f/intent-extract", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  return feature.api.POST(request,{path:[]});
}

async function extract(original) {
  const response = await post({ ...participants, original });
  assert.equal(response.status, 200);
  const intent = await response.json();
  assert.ok(intent.id && Number.isFinite(Date.parse(intent.createdAt)));
  assert.equal(intent.senderId, participants.senderId);
  assert.deepEqual(intent.recipientIds, participants.recipientIds);
  assert.deepEqual(intent.original,original);
  assert.ok(intent.emotion.label && intent.emotion.intensity >= 0 && intent.emotion.intensity <= 1);
  assert.ok(intent.summary.trim() && intent.topic.trim());
  return intent;
}

function localTime(stamp) {
  return new Intl.DateTimeFormat("de-AT",{ timeZone:"Europe/Vienna", hourCycle:"h23",
    hour:"2-digit", minute:"2-digit" }).format(new Date(stamp));
}

test("live: meeting time, room and reply deadline", async () => {
  const text = "äh, schau mal ob Do zehn passt fürs Projektmeeting, Raum 2, sag bis drei Bescheid";
  const intent = await extract({text,medium:"speech",audioUrl:"/files/test.webm"});
  assert.equal(intent.kind,"yes_no");
  assert.equal(localTime(intent.deadline),"15:00");
  const facts = [intent.summary,...intent.context.map(c=>c.value)].join(" ");
  assert.match(facts,/10(:00| Uhr)/);
  assert.match(facts,/Raum 2/);
});

test("live: distinct selectable options", async () => {
  const intent = await extract({text:"Wollt ihr für den Workshop lieber Pizza, Sushi oder Salat?",medium:"text"});
  assert.equal(intent.kind,"choice");
  assert.deepEqual(intent.options.map(o=>o.label.toLowerCase()),["pizza","sushi","salat"]);
  assert.equal(new Set(intent.options.map(o=>o.id)).size,3);
  assert.equal(intent.deadline,undefined);
});

test("live: departure times remain separate from shared travel details", async () => {
  const intent = await extract({text:"Welche Abfahrt passt dir besser, 08:30 oder 14:00? Treffpunkt ist Gleis 3.",medium:"text"});
  assert.equal(intent.kind,"choice");
  assert.match(intent.options[0].label,/08:30/);
  assert.match(intent.options[1].label,/14:00/);
  const shared = [intent.summary,...intent.context.map(c=>c.value)].join(" ");
  assert.match(shared,/Gleis 3/i);
  assert.doesNotMatch(shared,/08:30|14:00/);
});

test("live: uncertainty without reply deadline", async () => {
  const intent = await extract({text:"Ich glaube, wir könnten das Update eventuell bis Freitag schaffen, aber versprechen kann ich es nicht.",medium:"text"});
  assert.equal(intent.kind,"info");
  assert.equal(intent.deadline,undefined);
  assert.match(intent.summary,/könnt|eventuell|möglich|ungewiss|vielleicht|nicht|kein|unsicher|voraussichtlich/i);
});

test("live: English and noon deadline", async () => {
  const intent = await extract({text:"Can you join the video call at 16:00? Please let me know by noon.",medium:"text"});
  assert.match(intent.language,/^en/);
  assert.equal(localTime(intent.deadline),"12:00");
  assert.equal(intent.kind,"yes_no");
});

test("live: multi-question message extracts concrete points instead of meta-summary", async () => {
  const text = "ey B, ich wollte dich wegen unseres geplanten Wochenendes am See noch ein paar Dinge fragen. Hast du am Freitag schon ab 14 Uhr Zeit? Könntest du mich eventuell von zu Hause abholen, falls mein Auto bis dahin noch in der Werkstatt ist? Hast du eigentlich schon mit den anderen über die Übernachtung gesprochen? Sind alle damit einverstanden, dass wir zwei Nächte bleiben? Wäre es für dich in Ordnung, wenn wir die Kosten für den Campingplatz gleichmäßig auf alle aufteilen? Außerdem wollte ich wissen, ob du deinen Grill mitnehmen kannst. Hast du noch genügend Gas dafür? Könntest du dich auch um die Getränke kümmern, wenn ich dafür den restlichen Einkauf übernehme? Falls das Wetter schlechter wird als vorhergesagt, würdest du trotzdem mitkommen? Sollen wir vorsichtshalber nach einer überdachten Alternative suchen? Ach ja, hast du daran gedacht, dass wir am Sonntag spätestens um 16 Uhr wieder zu Hause sein müssen? Wäre es für dich machbar, bereits um 11 Uhr abzureisen? Liebe Grüße A";
  const intent = await extract({ text, medium: "text", language: "de" });
  assert.doesNotMatch(intent.summary, /^(mehrere|einige|verschiedene)\s+fragen/i);
  assert.ok(intent.context.length >= 6, `Erwartet >= 6 Kontext-Punkte, erhalten: ${intent.context.length}`);
  const joined = [intent.summary, ...intent.context.map(c => c.value)].join(" | ");
  for (const pattern of [/14:00/, /11:00/, /16:00/, /grill/i, /getränke/i, /kosten|camping/i, /abhol|auto/i]) {
    assert.match(joined, pattern, `Fehlender Punkt ${pattern} in: ${joined}`);
  }
  console.log("MULTI_EXTRACT:", JSON.stringify({ topic: intent.topic, kind: intent.kind, summary: intent.summary, context: intent.context }));
});

test("reject malformed inputs", async () => {
  for (const body of [null, {}, { ...participants, text:"test", recipientIds:[] },
    { ...participants, text:"test", recipientIds:[participants.senderId] },
    { ...participants, text:"test", recipientIds:["p2", participants.senderId] },
    { ...participants, original:{text:"test",medium:"other"} },
    { ...participants, original:{text:"test",medium:"text",language:"de_??"} },
    { ...participants, original:{text:"test",medium:"speech",audioUrl:42} },
    ...[17,"  ","x".repeat(4001)].map(text => ({ ...participants, text }))]) {
    assert.equal((await post(body)).status,400);
  }
  const oversized = new Request("http://localhost/api/f/intent-extract", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "x".repeat(24001),
  });
  assert.equal((await feature.api.POST(oversized, { path: [] })).status, 413);
});
