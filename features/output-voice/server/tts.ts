// output-voice · Server-Teil: ElevenLabs Text-to-Speech mit Ton passend zur Emotion.
// NUR serverseitig verwenden (API-Route). Der API-Key kommt aus process.env und
// verlässt nie den Server. Diese Datei importiert bewusst nichts, damit sie auch
// ohne Build direkt von Node geladen werden kann (siehe dev/server.mjs).

export type VoiceRequest = {
  /** Fertig gerenderter Text in der Sprache des Empfängers (aus render-message). */
  text: string;
  /** Voice-ID aus dem Profil des Absenders. Fehlt sie → Standardstimme. */
  voiceId?: string;
  /** Emotion des Intents, frei formuliert, z. B. „locker, etwas eilig“. */
  emotion?: string;
  /** Sprache des Empfängers (BCP-47, z. B. "de", "en"); nur für den Browser-Fallback nötig. */
  language?: string;
};

export type Mood =
  | "neutral"
  | "calm"
  | "happy"
  | "excited"
  | "urgent"
  | "serious"
  | "sad"
  | "annoyed";

type VoiceSettings = {
  stability: number;
  similarity_boost: number;
  style?: number;
  speed?: number;
};

export type SynthResult =
  | { ok: true; audio: ArrayBuffer; model: string; mood: Mood }
  | { ok: false; status: number; reason: string };

const API = "https://api.elevenlabs.io/v1/text-to-speech";
/** Ausdrucksstarkes Modell: versteht Audio-Tags wie [excited] im Text. */
const MODEL_EXPRESSIVE = "eleven_v3";
/** Schnelles, günstiges Modell als zweiter Versuch: Ton nur über voice_settings. */
const MODEL_FAST = "eleven_flash_v2_5";
/** Vorgefertigte ElevenLabs-Stimme, falls weder Profil noch ENV eine Voice-ID liefern. */
const BUILTIN_VOICE_ID = "JBFqnCBsd6RMkjVDRZzb";
/** Schutz für die Credits: längere Texte gehen an den Browser-Fallback. */
const MAX_CHARS = 800;
const CACHE_LIMIT = 50;

// Reihenfolge = Priorität: bei „locker, etwas eilig“ gewinnt „eilig“.
const MOOD_KEYWORDS: Array<[Mood, string[]]> = [
  ["annoyed", ["wütend", "verärgert", "genervt", "sauer", "frustriert", "angry", "annoyed", "frustrated", "upset"]],
  ["sad", ["traurig", "enttäuscht", "bedrückt", "niedergeschlagen", "sad", "disappointed", "unhappy"]],
  ["urgent", ["eilig", "dringend", "sofort", "gestresst", "hektisch", "asap", "urgent", "hurry", "rushed", "stressed"]],
  ["excited", ["begeistert", "aufgeregt", "euphorisch", "excited", "thrilled", "enthusiastic"]],
  ["happy", ["fröhlich", "froh", "freudig", "gut gelaunt", "glücklich", "happy", "glad", "cheerful", "joyful"]],
  ["serious", ["ernst", "besorgt", "sachlich", "förmlich", "serious", "worried", "concerned", "formal"]],
  ["calm", ["locker", "entspannt", "ruhig", "gelassen", "freundlich", "calm", "relaxed", "friendly", "casual"]],
];

// v3: Audio-Tag vor dem Text + Stabilität (v3 erlaubt nur 0, 0.5, 1; niedriger = ausdrucksstärker).
// Flash: kein Tag (würde vorgelesen), stattdessen style/speed/stability.
const MOODS: Record<Mood, { tag: string; v3Stability: 0 | 0.5 | 1; fast: VoiceSettings }> = {
  neutral: { tag: "", v3Stability: 0.5, fast: { stability: 0.5, similarity_boost: 0.75, style: 0, speed: 1 } },
  calm: { tag: "[calm]", v3Stability: 0.5, fast: { stability: 0.65, similarity_boost: 0.75, style: 0.1, speed: 0.95 } },
  happy: { tag: "[happy]", v3Stability: 0, fast: { stability: 0.4, similarity_boost: 0.75, style: 0.45, speed: 1.03 } },
  excited: { tag: "[excited]", v3Stability: 0, fast: { stability: 0.3, similarity_boost: 0.75, style: 0.65, speed: 1.08 } },
  urgent: { tag: "[urgently]", v3Stability: 0.5, fast: { stability: 0.45, similarity_boost: 0.75, style: 0.4, speed: 1.12 } },
  serious: { tag: "[serious]", v3Stability: 1, fast: { stability: 0.75, similarity_boost: 0.75, style: 0.1, speed: 0.97 } },
  sad: { tag: "[sad]", v3Stability: 0, fast: { stability: 0.6, similarity_boost: 0.75, style: 0.35, speed: 0.9 } },
  annoyed: { tag: "[annoyed]", v3Stability: 0, fast: { stability: 0.4, similarity_boost: 0.75, style: 0.55, speed: 1.05 } },
};

/** Freie Emotions-Beschreibung → eine von wenigen Stimmungen. */
export function detectMood(emotion?: string): Mood {
  const e = (emotion ?? "").toLowerCase();
  if (!e.trim()) return "neutral";
  for (const [mood, words] of MOOD_KEYWORDS) {
    if (words.some((w) => e.includes(w))) return mood;
  }
  return "neutral";
}

function pickVoiceId(fromProfile?: string): string {
  const candidates = [fromProfile, process.env.ELEVENLABS_DEFAULT_VOICE_ID, BUILTIN_VOICE_ID];
  // Nur einfache IDs zulassen: die ID landet im URL-Pfad.
  return candidates.find((id) => typeof id === "string" && /^[A-Za-z0-9]{10,40}$/.test(id)) ?? BUILTIN_VOICE_ID;
}

const cache = new Map<string, { audio: ArrayBuffer; model: string; mood: Mood }>();

/**
 * Erzeugt MP3 über ElevenLabs. Höchstens zwei API-Aufrufe pro Anfrage (v3, dann Flash),
 * gleiche Anfragen kommen aus dem Cache – keine Schleifen, kein doppeltes Bezahlen.
 */
export async function synthesize(input: VoiceRequest): Promise<SynthResult> {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) return { ok: false, status: 503, reason: "no-api-key" };

  const text = typeof input.text === "string" ? input.text.trim() : "";
  if (!text) return { ok: false, status: 400, reason: "empty-text" };
  if (text.length > MAX_CHARS) return { ok: false, status: 413, reason: "text-too-long" };

  const voiceId = pickVoiceId(input.voiceId);
  const mood = detectMood(input.emotion);
  const m = MOODS[mood];

  const cacheKey = JSON.stringify([voiceId, mood, text]);
  const hit = cache.get(cacheKey);
  if (hit) return { ok: true, ...hit };

  const attempts = [
    {
      model: MODEL_EXPRESSIVE,
      body: {
        text: m.tag ? `${m.tag} ${text}` : text,
        model_id: MODEL_EXPRESSIVE,
        voice_settings: { stability: m.v3Stability, similarity_boost: 0.75 },
      },
    },
    {
      model: MODEL_FAST,
      body: { text, model_id: MODEL_FAST, voice_settings: m.fast },
    },
  ];

  let failure = { status: 502, reason: "elevenlabs-unreachable" };
  for (const attempt of attempts) {
    try {
      const res = await fetch(`${API}/${voiceId}?output_format=mp3_44100_128`, {
        method: "POST",
        headers: { "xi-api-key": apiKey, "Content-Type": "application/json", Accept: "audio/mpeg" },
        body: JSON.stringify(attempt.body),
        signal: AbortSignal.timeout(20_000),
      });
      if (res.ok) {
        const audio = await res.arrayBuffer();
        if (cache.size >= CACHE_LIMIT) cache.delete(cache.keys().next().value as string);
        cache.set(cacheKey, { audio, model: attempt.model, mood });
        return { ok: true, audio, model: attempt.model, mood };
      }
      const detail = (await res.text().catch(() => "")).slice(0, 300);
      console.warn(`[output-voice] ${attempt.model} → HTTP ${res.status}: ${detail}`);
      failure = { status: 502, reason: `elevenlabs-${res.status}` };
      // Falscher Key oder Credits/Rate-Limit: ein zweites Modell hilft nicht.
      if (res.status === 401 || res.status === 402 || res.status === 429) break;
    } catch (err) {
      console.warn(`[output-voice] ${attempt.model} → ${(err as Error).name}: ${(err as Error).message}`);
      failure = { status: 502, reason: "elevenlabs-unreachable" };
    }
  }
  return { ok: false, ...failure };
}

/**
 * Handler für die API-Route (Web-Standard Request/Response, passt in Next.js Route Handlers).
 * Erfolg → audio/mpeg. Fehler → JSON { fallback: "browser", reason }, der Client nutzt dann Browser-TTS.
 */
export async function handleVoiceRequest(req: Request): Promise<Response> {
  if (req.method !== "POST") {
    return Response.json({ fallback: "browser", reason: "method-not-allowed" }, { status: 405 });
  }
  let body: VoiceRequest;
  try {
    body = (await req.json()) as VoiceRequest;
  } catch {
    return Response.json({ fallback: "browser", reason: "invalid-json" }, { status: 400 });
  }

  const result = await synthesize(body);
  if (!result.ok) {
    return Response.json({ fallback: "browser", reason: result.reason }, { status: result.status });
  }
  return new Response(result.audio, {
    status: 200,
    headers: {
      "Content-Type": "audio/mpeg",
      "Cache-Control": "no-store",
      "X-Voice-Model": result.model,
      "X-Voice-Mood": result.mood,
    },
  });
}
