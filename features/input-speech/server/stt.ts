// input-speech · Server-Teil: Aufnahme → Text über ElevenLabs Speech-to-Text (Scribe).
// NUR serverseitig verwenden (API-Route). Der API-Key kommt aus process.env.
// Keine Imports, damit dev/server.mjs die Datei ohne Build laden kann.

export type TranscribeResult =
  | { ok: true; text: string; language?: string; model: string }
  | { ok: false; status: number; reason: string };

const API = "https://api.elevenlabs.io/v1/speech-to-text";
/** Neuestes Modell zuerst; wird es (noch) nicht angeboten, einmal das ältere. */
const MODELS = ["scribe_v2", "scribe_v1"];
/** Schutz für die Credits: ~60 s Opus/AAC liegen deutlich darunter. */
const MAX_BYTES = 10 * 1024 * 1024;

const EXT: Record<string, string> = {
  "audio/webm": "webm",
  "audio/ogg": "ogg",
  "audio/mp4": "m4a",
  "audio/aac": "aac",
  "audio/mpeg": "mp3",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
};

/** "de", "de-AT", "deu" → "de" / "deu"; alles andere → undefined (automatisch erkennen). */
function languageCode(lang?: string | null): string | undefined {
  const m = (lang ?? "").trim().match(/^([a-zA-Z]{2,3})(?:[-_][a-zA-Z0-9]+)?$/);
  return m ? m[1].toLowerCase() : undefined;
}

// Scribe meldet ISO-639-3 ("deu"), der Vertrag nutzt BCP-47 ("de").
const ISO3_TO_1: Record<string, string> = {
  deu: "de", eng: "en", fra: "fr", spa: "es", ita: "it", por: "pt", nld: "nl", pol: "pl", tur: "tr",
  rus: "ru", ukr: "uk", ara: "ar", zho: "zh", cmn: "zh", jpn: "ja", kor: "ko", hrv: "hr", srp: "sr",
  bos: "bs", ces: "cs", slk: "sk", slv: "sl", hun: "hu", ron: "ro", ell: "el", swe: "sv", dan: "da",
  nor: "no", fin: "fi", hin: "hi", vie: "vi", fas: "fa", heb: "he",
};

function toBcp47(code?: string): string | undefined {
  if (!code) return undefined;
  const c = code.toLowerCase();
  return ISO3_TO_1[c] ?? c;
}

export async function transcribe(audio: Blob, language?: string | null): Promise<TranscribeResult> {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) return { ok: false, status: 503, reason: "no-api-key" };
  if (audio.size === 0) return { ok: false, status: 400, reason: "empty-audio" };
  if (audio.size > MAX_BYTES) return { ok: false, status: 413, reason: "audio-too-large" };

  const type = (audio.type || "audio/webm").split(";")[0];
  const lang = languageCode(language);

  let failure = { status: 502, reason: "elevenlabs-unreachable" };
  for (const model of MODELS) {
    const form = new FormData();
    form.append("model_id", model);
    form.append("file", audio, `aufnahme.${EXT[type] ?? "webm"}`);
    if (lang) form.append("language_code", lang);
    form.append("tag_audio_events", "false");

    try {
      const res = await fetch(API, {
        method: "POST",
        headers: { "xi-api-key": apiKey },
        body: form,
        signal: AbortSignal.timeout(30_000),
      });
      if (res.ok) {
        const data = (await res.json()) as { text?: string; language_code?: string };
        const text = (data.text ?? "").trim();
        if (!text) return { ok: false, status: 422, reason: "nothing-recognized" };
        return { ok: true, text, language: toBcp47(data.language_code ?? lang), model };
      }
      const detail = (await res.text().catch(() => "")).slice(0, 300);
      console.warn(`[input-speech] ${model} → HTTP ${res.status}: ${detail}`);
      failure = { status: 502, reason: `elevenlabs-${res.status}` };
      // Nur bei „Modell/Anfrage ungültig“ das ältere Modell probieren – sonst hilft es nicht.
      if (res.status !== 400 && res.status !== 404 && res.status !== 422) break;
    } catch (err) {
      console.warn(`[input-speech] ${model} → ${(err as Error).name}: ${(err as Error).message}`);
      failure = { status: 502, reason: "elevenlabs-unreachable" };
      break;
    }
  }
  return { ok: false, ...failure };
}

/**
 * Handler für die API-Route: POST mit der Aufnahme als Body (Content-Type audio/*),
 * optional ?language=de. Antwort: { text, language } oder { error, reason }.
 */
export async function handleTranscribeRequest(req: Request): Promise<Response> {
  if (req.method !== "POST") return Response.json({ error: true, reason: "method-not-allowed" }, { status: 405 });

  const type = req.headers.get("Content-Type") ?? "";
  if (!type.startsWith("audio/")) return Response.json({ error: true, reason: "not-audio" }, { status: 415 });

  const length = Number(req.headers.get("Content-Length") ?? 0);
  if (length > MAX_BYTES) return Response.json({ error: true, reason: "audio-too-large" }, { status: 413 });

  const audio = new Blob([await req.arrayBuffer()], { type });
  const language = new URL(req.url).searchParams.get("language");
  const result = await transcribe(audio, language);
  if (!result.ok) return Response.json({ error: true, reason: result.reason }, { status: result.status });
  return Response.json({ text: result.text, language: result.language, model: result.model });
}
