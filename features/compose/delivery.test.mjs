import test from "node:test";
import assert from "node:assert/strict";
import { feature as extraction } from "../intent-extract/feature.ts";
import { mockSender, mockProfiles } from "../../core/mocks/profiles.ts";
import { isLocalMode } from "../../core/data/mode.ts";
import { listIntentsFor, listIntentsFrom } from "../../core/data/intents.ts";
import { onIntentFor } from "../../core/data/realtime.ts";
import { upsertProfiles } from "../../core/data/profiles.ts";
import { deliver, prepare } from "./delivery.ts";

const senderId = mockSender.id;
const [first, second, other] = mockProfiles.filter(p => p.id !== senderId);
const original = { medium: "text", text: "Passt euch die Präsentation am Freitag um 10:00 in Raum 4?" };

test("do not submit empty, oversized or self-addressed drafts", async () => {
  for (const [ids, text] of [[[], original.text], [[senderId], original.text], [[first.id], "   "], [[first.id], "x".repeat(4001)]]) {
    await assert.rejects(prepare(senderId, ids, { ...original, text }, new AbortController().signal), /Empfänger/);
  }
});

test("live: preview, cancellation, delivery and retry for two recipients", async () => {
  assert.ok(process.env.DEEPSEEK_API_KEY?.trim(), "DEEPSEEK_API_KEY fehlt");
  // Use native, process-local storage. Same-tab listeners run without a cross-tab channel.
  process.env.NEXT_PUBLIC_DATA_MODE = "local";
  globalThis.window = { localStorage: sessionStorage };
  globalThis.BroadcastChannel = undefined;
  assert.ok(isLocalMode());
  await upsertProfiles(mockProfiles);
  const seen = [];
  const stops = [first, second, other].map(p => onIntentFor(p.id, i => seen.push([p.id, i.id])));
  try {
    const recipientIds = [first.id, second.id];
    const request = new Request("http://localhost/api/f/intent-extract", {
      method: "POST", body: JSON.stringify({ senderId, recipientIds, original }),
    });
    const res = await extraction.api.POST(request, { path: [] });
    assert.equal(res.status, 200);
    const intent = await res.json();
    assert.ok(intent.id && !intent.isFallback);
    assert.deepEqual(await listIntentsFrom(senderId), []);
    await assert.rejects(deliver(intent, undefined, AbortSignal.abort()), {name:"AbortError"});
    assert.equal(seen.length, 0);
    const saved = await deliver(intent);
    assert.deepEqual(await deliver(intent), saved);
    assert.deepEqual(seen, recipientIds.map(id => [id, intent.id]));
    assert.deepEqual(await listIntentsFor(first.id), [saved]);
    assert.deepEqual(await listIntentsFor(second.id), [saved]);
    assert.deepEqual(await listIntentsFor(other.id), []);
    assert.deepEqual(saved.original, original);
    assert.equal((await listIntentsFrom(senderId)).length, 1);
    await assert.rejects(deliver({ ...intent, recipientIds: [other.id] }));
  } finally {
    for (const stop of stops) stop();
  }
});
