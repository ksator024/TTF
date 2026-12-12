// messenger · Diagnose ohne Kosten: liegt Lisas Stimme im ElevenLabs-Konto des Deploys?
// GET /api/f/messenger/voice-check → Voice-ID aus dem Profil + Antwort von GET /v1/voices/<id> (Name, Kategorie oder Fehler).
// Gibt keinen Key und keine Kontodaten aus.
import { getProfile } from "@/core/data";
import { DEMO_VOICE } from "../seed";

export async function handleVoiceCheck(): Promise<Response> {
  let profileVoiceId: string | undefined;
  try {
    profileVoiceId = (await getProfile("m-lisa"))?.voiceId;
  } catch (e) {
    profileVoiceId = `Fehler: ${(e as Error).message}`;
  }
  const key = process.env.ELEVENLABS_API_KEY?.trim();
  const ids = [...new Set([profileVoiceId, DEMO_VOICE].filter((v): v is string => !!v && /^[A-Za-z0-9]{10,40}$/.test(v)))];
  const lookups: Record<string, unknown> = {};
  for (const id of ids) {
    if (!key) {
      lookups[id] = { error: "kein ELEVENLABS_API_KEY" };
      continue;
    }
    try {
      const res = await fetch(`https://api.elevenlabs.io/v1/voices/${id}`, { headers: { "xi-api-key": key }, signal: AbortSignal.timeout(8000) });
      const body = (await res.json().catch(() => ({}))) as { name?: string; category?: string; detail?: unknown };
      lookups[id] = res.ok ? { status: res.status, name: body.name, category: body.category } : { status: res.status, detail: body.detail };
    } catch (e) {
      lookups[id] = { error: (e as Error).message };
    }
  }
  return Response.json({ profileVoiceId, keySet: !!key, keyLength: key?.length ?? 0, lookups, defaultVoiceEnv: process.env.ELEVENLABS_DEFAULT_VOICE_ID ?? null });
}
