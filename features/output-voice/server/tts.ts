// output-voice · Server-Teil: ElevenLabs Text-to-Speech mit Ton passend zur Emotion.
// NUR serverseitig verwenden (API-Route). Der API-Key kommt aus process.env und
// verlässt nie den Server. Diese Datei importiert bewusst nichts, damit sie auch
// ohne Build direkt von Node geladen werden kann (siehe dev/server.mjs).

export type VoiceRequest = {
  /** Fertig gerenderter Text in der Sprache des Empfängers (aus render-message). */
  text: string;
  /** Voice-ID aus dem Profil des Absenders. Fehlt sie → Standardstimme. */
  voiceId?: string;
  /** Optionaler Name des Absenders (z. B. "Tom Weber", "Anna") für männlich/weiblich-Stimmwahl. */
  senderName?: string;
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
  use_speaker_boost?: boolean;
};

export type SynthResult =
  | { ok: true; audio: ArrayBuffer; model: string; mood: Mood }
  | { ok: false; status: number; reason: string };

const API = "https://api.elevenlabs.io/v1/text-to-speech";
/** Ausdrucksstarkes Modell: versteht Audio-Tags wie [excited] im Text. */
const MODEL_EXPRESSIVE = "eleven_v3";
/** Studio-Qualitätsmodell als zweiter Versuch: sehr natürlich mehrsprachig, Ton über voice_settings. */
const MODEL_QUALITY = "eleven_multilingual_v2";
/** Schnelles, günstiges Modell als dritter Versuch (Notfall-Fallback). */
const MODEL_FAST = "eleven_flash_v2_5";
/** Vorgefertigte weibliche ElevenLabs-Stimme (Sarah), falls weder Profil noch ENV eine gültige Voice-ID liefern. */
const BUILTIN_VOICE_ID = "EXAVITQu4vr4xnSDxMaL";
/** Vorgefertigte männliche ElevenLabs-Stimme (George), live verifiziert auf eleven_v3. */
const BUILTIN_VOICE_MALE = "JBFqnCBsd6RMkjVDRZzb";
/** Schutz für die Credits: längere Texte werden sauber gekürzt statt abgelehnt. */
const MAX_CHARS = 1200;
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

// v3: Audio-Tag vor dem Text + Stabilität (0.5 = Natural vermeidet Akzent-Drift/Artefakte; 1 = Robust).
// Multilingual v2 / Flash: kein Tag (würde vorgelesen), stattdessen style/speed/stability + speaker boost.
const MOODS: Record<Mood, { tag: string; v3Stability: 0 | 0.5 | 1; fast: VoiceSettings }> = {
  neutral: { tag: "", v3Stability: 0.5, fast: { stability: 0.5, similarity_boost: 0.8, style: 0, speed: 1, use_speaker_boost: true } },
  calm: { tag: "[calm]", v3Stability: 0.5, fast: { stability: 0.65, similarity_boost: 0.8, style: 0.1, speed: 0.95, use_speaker_boost: true } },
  happy: { tag: "[happy]", v3Stability: 0.5, fast: { stability: 0.45, similarity_boost: 0.8, style: 0.45, speed: 1.03, use_speaker_boost: true } },
  excited: { tag: "[excited]", v3Stability: 0.5, fast: { stability: 0.35, similarity_boost: 0.8, style: 0.6, speed: 1.08, use_speaker_boost: true } },
  urgent: { tag: "[urgently]", v3Stability: 0.5, fast: { stability: 0.45, similarity_boost: 0.8, style: 0.4, speed: 1.12, use_speaker_boost: true } },
  serious: { tag: "[serious]", v3Stability: 1, fast: { stability: 0.75, similarity_boost: 0.8, style: 0.1, speed: 0.97, use_speaker_boost: true } },
  sad: { tag: "[sad]", v3Stability: 0.5, fast: { stability: 0.6, similarity_boost: 0.8, style: 0.35, speed: 0.9, use_speaker_boost: true } },
  annoyed: { tag: "[annoyed]", v3Stability: 0.5, fast: { stability: 0.45, similarity_boost: 0.8, style: 0.5, speed: 1.05, use_speaker_boost: true } },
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

const MALE_FIRST_NAMES = new Set([
  "ben", "david", "tom", "markus", "fabio", "matteo", "moritz", "milan", "lukas", "luca", "lucas",
  "max", "maximilian", "alexander", "paul", "leon", "jonas", "felix", "elias", "noah", "julian",
  "tobias", "stefan", "stephan", "florian", "sebastian", "christian", "thomas", "andreas", "michael",
  "martin", "peter", "daniel", "simon", "jan", "tim", "niklas", "nicolas", "philipp", "patrick",
  "marco", "marko", "oliver", "kevin", "johannes", "jakob", "jacob", "anton", "emil", "oskar", "oscar",
  "liam", "finn", "benjamin", "matthias", "christoph", "dominik", "manuel", "marcel", "dennis",
  "raphael", "rafael", "gabriel", "samuel", "valentin", "vincent", "roman", "bernhard", "georg",
  "franz", "karl", "hans", "wolfgang", "klaus", "jurgen", "werner", "harald", "roland", "gerhard",
  "helmut", "manfred", "robert", "richard", "james", "john", "william", "henry", "george", "charles",
  "charlie", "jack", "adam", "eric", "erik", "mark", "mike", "chris", "ryan", "matt", "steve", "nick",
  "sam", "leo", "theo", "hugo", "louis", "arthur", "pierre", "jean", "antoine", "kenji", "hiroshi",
  "takashi", "taro", "daiki", "ren", "haruto", "sota", "yuto", "ryo", "kaito", "shota", "koji",
  "masaru", "akira", "soren", "lars", "sven", "nils", "hendrik", "bastian", "fabian", "kilian",
  "ivan", "dario", "mario", "bruno", "carlos", "diego", "mateo", "miguel", "sergio", "antonio",
  "jose", "juan", "luis", "pedro", "omar", "ali", "amir", "tariq", "yusuf", "mehmet", "emre", "can",
]);

/** Erkennt anhand des Vornamens, ob eine männliche oder weibliche Fallback-Stimme passt. */
export function detectVoiceGender(senderName?: string): "male" | "female" {
  const first = (senderName ?? "")
    .trim()
    .split(/[\s,._-]+/)[0]
    ?.toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  return first && MALE_FIRST_NAMES.has(first) ? "male" : "female";
}

const unknownVoices = new Set<string>();

/**
 * Stimmen in Versuchsreihenfolge: Profil → ENV-Standard → eingebaute Stimme (männlich/weiblich).
 * Nur einfache IDs (die ID landet im URL-Pfad), ohne Duplikate und ohne bereits als unbekannt gemeldete.
 * Die eingebaute Stimme bleibt immer als letzter Versuch drin.
 */
export function voiceCandidates(fromProfile?: string, senderName?: string): string[] {
  const gender = detectVoiceGender(senderName);
  const builtin = gender === "male" ? BUILTIN_VOICE_MALE : BUILTIN_VOICE_ID;
  const rawProfile = fromProfile?.trim();
  // Generischen weiblichen Client-Fallback (z. B. aus messenger/voice.ts) bei männlichen Absendern ersetzen.
  const profileVoice = gender === "male" && rawProfile === BUILTIN_VOICE_ID ? undefined : rawProfile;
  const envDefault = gender === "male"
    ? process.env.ELEVENLABS_MALE_VOICE_ID?.trim()
    : process.env.ELEVENLABS_DEFAULT_VOICE_ID?.trim();
  const ids = [profileVoice, envDefault].filter(
    (id): id is string => typeof id === "string" && /^[A-Za-z0-9]{10,40}$/.test(id) && !unknownVoices.has(id),
  );
  return [...new Set([...ids, builtin])];
}

/** 404 von ElevenLabs heißt nur dann „Stimme gibt es nicht“, wenn die Antwort das auch sagt. */
export function isVoiceNotFound(status: number, detail: string): boolean {
  return status === 404 && /voice[_ ]?not[_ ]?found|voice_id/i.test(detail);
}

function clipText(raw: string, max: number): string {
  if (raw.length <= max) return raw;
  const slice = raw.slice(0, max - 2);
  const cut = slice.lastIndexOf(" ");
  return (cut > max * 0.6 ? slice.slice(0, cut) : slice).trimEnd() + " …";
}

const cache = new Map<string, { audio: ArrayBuffer; model: string; mood: Mood }>();

/**
 * Erzeugt MP3 über ElevenLabs. Bei `voice_not_found` geht es weiter zur nächsten Stimme
 * (ENV-Standard, dann eingebaute Stimme Sarah). Gleiche Anfragen kommen aus dem Cache.
 */
export async function synthesize(input: VoiceRequest): Promise<SynthResult> {
  const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
  if (!apiKey) return { ok: false, status: 503, reason: "no-api-key" };

  const rawText = typeof input.text === "string" ? input.text.trim() : "";
  if (!rawText) return { ok: false, status: 400, reason: "empty-text" };
  const text = clipText(rawText, MAX_CHARS);

  const voices = voiceCandidates(input.voiceId, input.senderName);
  const mood = detectMood(input.emotion);
  const m = MOODS[mood];

  const overrideRaw = process.env.ELEVENLABS_MODEL_ID?.trim();
  const overrideModel = overrideRaw && /^[a-z0-9_.-]{3,64}$/i.test(overrideRaw) ? overrideRaw : "";

  for (const v of voices) {
    const hit = cache.get(JSON.stringify([v, mood, overrideModel, text]));
    if (hit) return { ok: true, ...hit };
  }

  const makeAttempt = (model: string) =>
    model === MODEL_EXPRESSIVE
      ? {
          model,
          body: {
            text: m.tag ? `${m.tag} ${text}` : text,
            model_id: model,
            voice_settings: { stability: m.v3Stability, similarity_boost: 0.8 },
          },
        }
      : {
          model,
          body: { text, model_id: model, voice_settings: m.fast },
        };

  const modelOrder = [...new Set([overrideModel, MODEL_EXPRESSIVE, MODEL_QUALITY, MODEL_FAST].filter(Boolean))];
  const attempts = modelOrder.map(makeAttempt);

  let failure = { status: 502, reason: "elevenlabs-unreachable" };
  for (const voiceId of voices) {
    let voiceNotFound = false;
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
          const cacheKey = JSON.stringify([voiceId, mood, overrideModel, text]);
          if (cache.size >= CACHE_LIMIT) cache.delete(cache.keys().next().value as string);
          cache.set(cacheKey, { audio, model: attempt.model, mood });
          return { ok: true, audio, model: attempt.model, mood };
        }
        const detail = (await res.text().catch(() => "")).slice(0, 300);
        console.warn(`[output-voice] ${attempt.model} (${voiceId}) → HTTP ${res.status}: ${detail}`);
        failure = { status: 502, reason: `elevenlabs-${res.status}` };
        // Voice-ID im Account unbekannt (#119) → nächste Stimme statt zweites Modell mit toter ID.
        // Die eingebaute Stimme wird nie gesperrt, sie ist der letzte Versuch.
        if (isVoiceNotFound(res.status, detail)) {
          if (voiceId !== BUILTIN_VOICE_ID && voiceId !== BUILTIN_VOICE_MALE) unknownVoices.add(voiceId);
          voiceNotFound = true;
          break;
        }
        // Falscher Key oder Credits/Rate-Limit: ein zweites Modell hilft nicht.
        if (res.status === 401 || res.status === 402 || res.status === 429) return { ok: false, ...failure };
      } catch (err) {
        console.warn(`[output-voice] ${attempt.model} (${voiceId}) → ${(err as Error).name}: ${(err as Error).message}`);
        failure = { status: 502, reason: "elevenlabs-unreachable" };
      }
    }
    if (!voiceNotFound) break;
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
