import { getSupabase } from "./client";

export const AUDIO_BUCKET = "audio";

const EXT: Record<string, string> = {
  "audio/webm": "webm",
  "audio/ogg": "ogg",
  "audio/mp4": "m4a",
  "audio/mpeg": "mp3",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
};

/**
 * Lädt eine Original-Aufnahme hoch und liefert die öffentliche, abspielbare URL
 * (→ `Original.audioUrl`). Für MediaRecorder-Blobs (Chrome: webm, Safari: mp4).
 */
export async function uploadAudio(blob: Blob, prefix = "original"): Promise<string> {
  const type = (blob.type || "audio/webm").split(";")[0];
  const ext = EXT[type] ?? "bin";
  const path = `${prefix}/${Date.now()}-${crypto.randomUUID()}.${ext}`;

  const storage = getSupabase().storage.from(AUDIO_BUCKET);
  const { error } = await storage.upload(path, blob, { contentType: type, upsert: false });
  if (error) throw new Error(`Audio hochladen: ${error.message}`);

  return storage.getPublicUrl(path).data.publicUrl;
}
