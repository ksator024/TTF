import test from "node:test";
import assert from "node:assert/strict";
import { detectVoiceGender, handleVoiceRequest, synthesize } from "./tts.ts";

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

test("uses natural v3 stability, falls back through eleven_multilingual_v2 to eleven_flash_v2_5, and respects ELEVENLABS_MODEL_ID", async () => {
  const prevKey = process.env.ELEVENLABS_API_KEY;
  const prevDefault = process.env.ELEVENLABS_DEFAULT_VOICE_ID;
  const prevModel = process.env.ELEVENLABS_MODEL_ID;
  const origFetch = globalThis.fetch;
  try {
    process.env.ELEVENLABS_API_KEY = "test-key";
    delete process.env.ELEVENLABS_DEFAULT_VOICE_ID;
    delete process.env.ELEVENLABS_MODEL_ID;

    // 1) v3 fails with 500 -> falls back to eleven_multilingual_v2 (with speaker boost, no [happy] tag)
    const calls1 = [];
    globalThis.fetch = async (_url, init) => {
      const body = JSON.parse(String(init?.body ?? "{}"));
      calls1.push(body);
      if (body.model_id === "eleven_v3") return new Response("upstream error", { status: 500 });
      return new Response(new Uint8Array([9, 8, 7]), { status: 200, headers: { "Content-Type": "audio/mpeg" } });
    };
    const r1 = await synthesize({ text: "Super, bis morgen!", emotion: "fröhlich" });
    assert.equal(r1.ok, true);
    if (r1.ok) assert.equal(r1.model, "eleven_multilingual_v2");
    assert.equal(calls1.length, 2);
    assert.equal(calls1[0].model_id, "eleven_v3");
    assert.equal(calls1[0].voice_settings.stability, 0.5);
    assert.equal(calls1[0].voice_settings.similarity_boost, 0.8);
    assert.equal(calls1[1].model_id, "eleven_multilingual_v2");
    assert.equal(calls1[1].text, "Super, bis morgen!");
    assert.equal(calls1[1].voice_settings.use_speaker_boost, true);

    // 2) v3 + multilingual_v2 fail with 500 -> falls back to eleven_flash_v2_5
    const calls2 = [];
    globalThis.fetch = async (_url, init) => {
      const body = JSON.parse(String(init?.body ?? "{}"));
      calls2.push(body);
      if (body.model_id !== "eleven_flash_v2_5") return new Response("upstream error", { status: 500 });
      return new Response(new Uint8Array([4, 5, 6]), { status: 200, headers: { "Content-Type": "audio/mpeg" } });
    };
    const r2 = await synthesize({ text: "Dritte Stufe testen", emotion: "begeistert" });
    assert.equal(r2.ok, true);
    if (r2.ok) assert.equal(r2.model, "eleven_flash_v2_5");
    assert.deepEqual(calls2.map((c) => c.model_id), ["eleven_v3", "eleven_multilingual_v2", "eleven_flash_v2_5"]);

    // 3) ELEVENLABS_MODEL_ID override prioritizes eleven_multilingual_v2 first
    process.env.ELEVENLABS_MODEL_ID = "eleven_multilingual_v2";
    const calls3 = [];
    globalThis.fetch = async (_url, init) => {
      const body = JSON.parse(String(init?.body ?? "{}"));
      calls3.push(body);
      return new Response(new Uint8Array([1, 2, 3]), { status: 200, headers: { "Content-Type": "audio/mpeg" } });
    };
    const r3 = await synthesize({ text: "Direkt mit Multilingual v2", emotion: "fröhlich" });
    assert.equal(r3.ok, true);
    if (r3.ok) assert.equal(r3.model, "eleven_multilingual_v2");
    assert.equal(calls3.length, 1);
    assert.equal(calls3[0].model_id, "eleven_multilingual_v2");
    assert.equal(calls3[0].text, "Direkt mit Multilingual v2");
  } finally {
    globalThis.fetch = origFetch;
    process.env.ELEVENLABS_API_KEY = prevKey;
    process.env.ELEVENLABS_DEFAULT_VOICE_ID = prevDefault;
    process.env.ELEVENLABS_MODEL_ID = prevModel;
  }
});

test("selects male voice (George) for male speakers and female voice (Sarah) for female speakers", async () => {
  for (const name of ["Tom Weber", "Markus Huber", "Ben", "David", "Fabio", "Matteo", "Kenji Tanaka"]) {
    assert.equal(detectVoiceGender(name), "male", `expected male for ${name}`);
  }
  for (const name of ["Anna", "Lisa Berger", "Carla", "Aiko Tanaka", undefined, ""]) {
    assert.equal(detectVoiceGender(name), "female", `expected female for ${String(name)}`);
  }

  const prevKey = process.env.ELEVENLABS_API_KEY;
  const prevDefault = process.env.ELEVENLABS_DEFAULT_VOICE_ID;
  const prevMale = process.env.ELEVENLABS_MALE_VOICE_ID;
  const prevModel = process.env.ELEVENLABS_MODEL_ID;
  const origFetch = globalThis.fetch;
  try {
    process.env.ELEVENLABS_API_KEY = "test-key";
    delete process.env.ELEVENLABS_DEFAULT_VOICE_ID;
    delete process.env.ELEVENLABS_MALE_VOICE_ID;
    delete process.env.ELEVENLABS_MODEL_ID;

    const urls = [];
    globalThis.fetch = async (url) => {
      const u = String(url);
      urls.push(u);
      if (u.includes("CustomBenVoice12345")) return new Response("voice_not_found", { status: 404 });
      return new Response(new Uint8Array([1, 2, 3]), { status: 200, headers: { "Content-Type": "audio/mpeg" } });
    };

    // 1) Male speaker without voiceId -> George
    const rTom = await synthesize({ text: "Hallo Aiko", senderName: "Tom Weber" });
    assert.equal(rTom.ok, true);
    assert.match(urls[0], /JBFqnCBsd6RMkjVDRZzb/);

    // 2) Male speaker with generic female fallback voiceId (from messenger/voice.ts) -> George
    const rMarkus = await synthesize({ text: "Bin gleich da", senderName: "Markus Huber", voiceId: "EXAVITQu4vr4xnSDxMaL" });
    assert.equal(rMarkus.ok, true);
    assert.match(urls[1], /JBFqnCBsd6RMkjVDRZzb/);

    // 3) Male speaker with custom cloned voiceId -> tries custom first, falls back on 404 to George
    const rBen = await synthesize({ text: "Treffpunkt Raum 2", senderName: "Ben", voiceId: "CustomBenVoice12345" });
    assert.equal(rBen.ok, true);
    assert.match(urls[2], /CustomBenVoice12345/);
    assert.match(urls[3], /JBFqnCBsd6RMkjVDRZzb/);

    // 4) Female speaker without voiceId -> Sarah
    const rAiko = await synthesize({ text: "はい、わかりました", senderName: "Aiko Tanaka" });
    assert.equal(rAiko.ok, true);
    assert.match(urls[4], /EXAVITQu4vr4xnSDxMaL/);
  } finally {
    globalThis.fetch = origFetch;
    process.env.ELEVENLABS_API_KEY = prevKey;
    process.env.ELEVENLABS_DEFAULT_VOICE_ID = prevDefault;
    process.env.ELEVENLABS_MALE_VOICE_ID = prevMale;
    process.env.ELEVENLABS_MODEL_ID = prevModel;
  }
});
