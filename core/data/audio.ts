import { getSupabase } from "./client";
import { isLocalMode } from "./mode";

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
  // Lokal: Data-URL, damit auch andere Tabs die Aufnahme abspielen können.
  if (isLocalMode()) return blobToDataUrl(blob);

  const type = (blob.type || "audio/webm").split(";")[0];
  const ext = EXT[type] ?? "bin";
  const path = `${prefix}/${Date.now()}-${crypto.randomUUID()}.${ext}`;

  const storage = getSupabase().storage.from(AUDIO_BUCKET);
  const { error } = await storage.upload(path, blob, { contentType: type, upsert: false });
  if (error) throw new Error(`Audio hochladen: ${error.message}`);

  return storage.getPublicUrl(path).data.publicUrl;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Audio lesen fehlgeschlagen"));
    reader.readAsDataURL(blob);
  });
}
