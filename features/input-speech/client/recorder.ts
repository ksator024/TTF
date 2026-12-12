// input-speech · Client-Teil: Mikro-Aufnahme (Chrome: webm/Opus, Safari: mp4/AAC) und Transkription.
//
// Entscheidung: Aufnehmen + ElevenLabs Speech-to-Text statt Web Speech API, weil
//  - die Web Speech API in iPhone-Safari unzuverlässig ist,
//  - wir die Original-Aufnahme ohnehin speichern müssen (SPEC: Original bleibt erhalten).
// Mikrofon braucht HTTPS (oder localhost). Aufnahme muss durch ein Tippen gestartet werden.
//
// Keine Imports, nur „löschbare“ TypeScript-Syntax → dev/server.mjs liefert die Datei ohne Build aus.

export type Recording = { audio: Blob; mimeType: string; durationMs: number };
export type Transcription = { text: string; language?: string };

const MIME_CANDIDATES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/aac", "audio/ogg;codecs=opus"];
/** Längste Aufnahme – schützt Credits und Upload. */
export const MAX_RECORDING_MS = 60_000;

export function isRecordingSupported(): boolean {
  return (
    typeof navigator !== "undefined" &&
    typeof window !== "undefined" &&
    window.isSecureContext &&
    !!navigator.mediaDevices &&
    typeof navigator.mediaDevices.getUserMedia === "function" &&
    typeof MediaRecorder !== "undefined"
  );
}

function pickMimeType(): string {
  if (typeof MediaRecorder.isTypeSupported !== "function") return "";
  return MIME_CANDIDATES.find((t) => MediaRecorder.isTypeSupported(t)) ?? "";
}

export class SpeechRecorder {
  private recorder: MediaRecorder | null = null;
  private stream: MediaStream | null = null;
  private chunks: Blob[] = [];
  private startedAt = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private finished: Promise<Recording> | null = null;
  private resolveFinished: ((r: Recording) => void) | null = null;
  private rejectFinished: ((e: Error) => void) | null = null;

  get recording(): boolean {
    return this.recorder?.state === "recording";
  }

  /** Startet die Aufnahme (fragt beim ersten Mal nach Mikrofon-Erlaubnis). Aus einem Tipp aufrufen. */
  async start(maxMs: number = MAX_RECORDING_MS): Promise<void> {
    if (this.recording) return;
    if (!isRecordingSupported()) throw new Error("recording-not-supported");

    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
    const mimeType = pickMimeType();
    const recorder = mimeType ? new MediaRecorder(this.stream, { mimeType }) : new MediaRecorder(this.stream);
    this.recorder = recorder;
    this.chunks = [];

    this.finished = new Promise<Recording>((resolve, reject) => {
      this.resolveFinished = resolve;
      this.rejectFinished = reject;
    });
    this.finished.catch(() => undefined); // Abbruch ohne Zuhörer ist kein Fehler

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) this.chunks.push(e.data);
    };
    recorder.onstop = () => {
      const type = (recorder.mimeType || mimeType || "audio/webm").split(";")[0];
      const audio = new Blob(this.chunks, { type });
      const durationMs = Date.now() - this.startedAt;
      this.cleanup();
      if (audio.size === 0) this.rejectFinished?.(new Error("empty-recording"));
      else this.resolveFinished?.({ audio, mimeType: type, durationMs });
    };
    recorder.onerror = () => {
      this.cleanup();
      this.rejectFinished?.(new Error("recorder-error"));
    };

    // timeslice: Safari liefert sonst manchmal erst beim Stopp (oder gar keine) Daten.
    recorder.start(1000);
    this.startedAt = Date.now();
    this.timer = setTimeout(() => this.stop().catch(() => undefined), maxMs);
  }

  /** Wartet, bis die Aufnahme endet (stop(), Zeitlimit oder Abbruch), ohne sie selbst zu beenden. */
  done(): Promise<Recording> {
    return this.finished ?? Promise.reject(new Error("not-recording"));
  }

  /** Beendet die Aufnahme und liefert das Audio. */
  stop(): Promise<Recording> {
    if (!this.recorder || !this.finished) return Promise.reject(new Error("not-recording"));
    if (this.recorder.state !== "inactive") this.recorder.stop();
    return this.finished;
  }

  /** Bricht ab, ohne Ergebnis. */
  cancel(): void {
    if (this.recorder && this.recorder.state !== "inactive") {
      this.recorder.onstop = null;
      this.recorder.stop();
    }
    this.cleanup();
    this.rejectFinished?.(new Error("cancelled"));
  }

  private cleanup(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    // Mikro freigeben, sonst bleibt die Anzeige (iPhone: oranger Punkt) an.
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.recorder = null;
  }
}

/** Schickt die Aufnahme an die eigene API-Route (dort liegt der Key). */
export async function transcribe(
  audio: Blob,
  opts: { endpoint?: string; language?: string; signal?: AbortSignal } = {},
): Promise<Transcription> {
  const endpoint = opts.endpoint ?? "/api/f/input-speech";
  const url = opts.language ? `${endpoint}?language=${encodeURIComponent(opts.language)}` : endpoint;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": audio.type || "audio/webm" },
    body: audio,
    signal: opts.signal,
  });
  const data = (await res.json().catch(() => ({}))) as { text?: string; language?: string; reason?: string };
  if (!res.ok || !data.text) throw new Error(data.reason ?? `http-${res.status}`);
  return { text: data.text, language: data.language };
}
