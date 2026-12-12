import test from "node:test";
import assert from "node:assert/strict";
import { handleVoiceRequest, synthesize } from "./tts.ts";

test("rejects wrong method, missing key and empty text cleanly", async () => {
  const prevKey = process.env.ELEVENLABS_API_KEY;
  try {
    const badMethod = await handleVoiceRequest(new Request("http://localhost/api/f/output-voice", { method: "GET" }));
    assert.equal(badMethod.status, 405);

    process.env.ELEVENLABS_API_KEY = "";
    const noKey = await handleVoiceRequest(new Request("http://localhost/api/f/output-voice", {
      method: "POST",
      body: JSON.stringify({ text: "Hallo" }),
    }));
    assert.equal(noKey.status, 503);
    assert.equal((await noKey.json()).reason, "no-api-key");

    process.env.ELEVENLABS_API_KEY = "  test-key  ";
    const empty = await handleVoiceRequest(new Request("http://localhost/api/f/output-voice", {
      method: "POST",
      body: JSON.stringify({ text: "   " }),
    }));
    assert.equal(empty.status, 400);
    assert.equal((await empty.json()).reason, "empty-text");
  } finally {
    process.env.ELEVENLABS_API_KEY = prevKey;
  }
});

test("404 on unknown profile voiceId falls back to Sarah (EXAVITQu4vr4xnSDxMaL) and trims key", async () => {
  const prevKey = process.env.ELEVENLABS_API_KEY;
  const prevDefault = process.env.ELEVENLABS_DEFAULT_VOICE_ID;
  const origFetch = globalThis.fetch;
  const calls = [];
  try {
    process.env.ELEVENLABS_API_KEY = "  trimmed-key\n";
    delete process.env.ELEVENLABS_DEFAULT_VOICE_ID;
    globalThis.fetch = async (url, init) => {
      const u = String(url);
      calls.push({ url: u, key: init?.headers?.["xi-api-key"], body: JSON.parse(String(init?.body ?? "{}")) });
      if (u.includes("X24RLWYDIeMiMSGYB7Nq")) {
        return new Response("voice not found", { status: 404 });
      }
      return new Response(new Uint8Array([1, 2, 3, 4]), {
        status: 200,
        headers: { "Content-Type": "audio/mpeg" },
      });
    };

    const res = await synthesize({ text: "Hallo Carla", voiceId: "X24RLWYDIeMiMSGYB7Nq", emotion: "locker" });
    assert.equal(res.ok, true);
    assert.equal(calls.length, 2);
    assert.equal(calls[0].key, "trimmed-key");
    assert.match(calls[0].url, /X24RLWYDIeMiMSGYB7Nq/);
    assert.match(calls[1].url, /EXAVITQu4vr4xnSDxMaL/);

    // Subsequent call with the same dead voiceId skips the 404 directly
    const res2 = await synthesize({ text: "Zweite Nachricht", voiceId: "X24RLWYDIeMiMSGYB7Nq" });
    assert.equal(res2.ok, true);
    assert.equal(calls.length, 3);
    assert.match(calls[2].url, /EXAVITQu4vr4xnSDxMaL/);

    // Long text (> 1200 chars) is clipped cleanly instead of returning 413
    const longText = "Wochenende am See Planung ".repeat(70);
    const res3 = await synthesize({ text: longText, voiceId: "X24RLWYDIeMiMSGYB7Nq" });
    assert.equal(res3.ok, true);
    assert.ok(calls[3].body.text.length <= 1200);
  } finally {
    globalThis.fetch = origFetch;
    process.env.ELEVENLABS_API_KEY = prevKey;
    process.env.ELEVENLABS_DEFAULT_VOICE_ID = prevDefault;
  }
});
