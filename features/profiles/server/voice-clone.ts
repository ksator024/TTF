import "server-only";

/**
 * Stimmenprofil per ElevenLabs Instant Voice Cloning.
 * POST /api/f/profiles/voice  (multipart: `audio` = Aufnahme, `name` = Anzeigename)
 * → `{ voiceId }` oder `{ fallback: "default", reason }` (Profil nutzt dann die Standardstimme).
 *
 * Genau ein ElevenLabs-Aufruf pro Anfrage, keine Wiederholung → Credits geschützt.
 * Doku: https://elevenlabs.io/docs/api-reference/voices/ivc/create
 */
const API = "https://api.elevenlabs.io/v1/voices/add";
const MAX_BYTES = 10 * 1024 * 1024;
const MIN_BYTES = 8 * 1024;

type Fallback = { fallback: "default"; reason: string };

const fallback = (reason: string, status = 200) =>
  Response.json({ fallback: "default", reason } satisfies Fallback, { status });

export async function handleVoiceClone(req: Request): Promise<Response> {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) return fallback("ELEVENLABS_API_KEY fehlt – Standardstimme.");

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return Response.json({ error: "Erwarte multipart/form-data." }, { status: 400 });
  }

  const audio = form.get("audio");
  const name = String(form.get("name") ?? "").trim().slice(0, 60) || "Profil";
  if (!(audio instanceof Blob)) return Response.json({ error: "Feld `audio` fehlt." }, { status: 400 });
  if (audio.size < MIN_BYTES) return Response.json({ error: "Aufnahme zu kurz." }, { status: 400 });
  if (audio.size > MAX_BYTES) return Response.json({ error: "Aufnahme zu groß (max. 10 MB)." }, { status: 413 });
  const type = (audio.type || "audio/webm").split(";")[0];
  if (!type.startsWith("audio/") && type !== "video/webm" && type !== "video/mp4") {
    return Response.json({ error: "Nur Audio-Dateien." }, { status: 415 });
  }

  const ext = type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : type.includes("wav") ? "wav" : "webm";
  const body = new FormData();
  body.append("name", `${name} · Meant`);
  body.append("files", new File([audio], `stimme.${ext}`, { type }));
  body.append("remove_background_noise", "true");
  body.append("description", "Stimmenprofil aus dem Onboarding");

  try {
    const res = await fetch(API, { method: "POST", headers: { "xi-api-key": apiKey }, body });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      console.warn("[profiles] Voice Clone fehlgeschlagen:", res.status, detail.slice(0, 300));
      return fallback(`ElevenLabs ${res.status} – Standardstimme.`);
    }
    const data = (await res.json()) as { voice_id?: string; requires_verification?: boolean };
    if (!data.voice_id) return fallback("Keine Voice-ID erhalten – Standardstimme.");
    return Response.json({ voiceId: data.voice_id, requiresVerification: !!data.requires_verification });
  } catch (e) {
    console.warn("[profiles] Voice Clone Netzwerkfehler:", e);
    return fallback("ElevenLabs nicht erreichbar – Standardstimme.");
  }
}
