// output-voice · Client-Teil: spielt Nachrichten automatisch ab, auch auf dem iPhone.
//
// iOS-Safari spielt Ton nur, wenn das Abspielen durch ein Tippen ausgelöst wurde.
// Lösung: Beim einmaligen Tippen auf „🔊 Ton aktivieren“ ruft unlock() play() auf einem
// <audio>-Element auf (mit Stille). Danach darf genau DIESES Element auch ohne Tippen
// spielen – deshalb wird es für alle weiteren Nachrichten wiederverwendet.
// Bewusst <audio> statt Web Audio: Web Audio wird vom iPhone-Stummschalter stummgeschaltet.
//
// Keine Imports, nur „löschbare“ TypeScript-Syntax: so kann dev/server.mjs die Datei ohne
// Build an den Browser geben.

export type VoiceRequest = {
  text: string;
  voiceId?: string;
  senderName?: string;
  emotion?: string;
  language?: string;
};

export type PlayResult = {
  via: "elevenlabs" | "browser" | "none";
  model?: string;
  mood?: string;
  reason?: string;
};

export class VoicePlayer {
  private endpoint: string;
  private audio: HTMLAudioElement | null = null;
  private objectUrl: string | null = null;
  private isUnlocked = false;
  private queue: Promise<unknown> = Promise.resolve();

  constructor(endpoint: string = "/api/f/output-voice") {
    this.endpoint = endpoint;
  }

  get unlocked(): boolean {
    return this.isUnlocked;
  }

  /**
   * MUSS direkt im Klick-/Tipp-Handler aufgerufen werden, ohne vorheriges await,
   * sonst zählt es auf iOS nicht als Nutzeraktion.
   */
  unlock(): Promise<void> {
    const audio = this.audio ?? new Audio();
    audio.setAttribute("playsinline", "");
    audio.preload = "auto";
    this.audio = audio;
    audio.src = silentWavUrl();
    const started = audio.play(); // synchron im Tipp-Handler

    // Browser-Fallback ebenfalls freischalten (iOS verlangt das erste speak() im Tipp).
    if (typeof speechSynthesis !== "undefined") {
      const warmup = new SpeechSynthesisUtterance(" ");
      warmup.volume = 0;
      speechSynthesis.speak(warmup);
    }

    return started.then(
      () => {
        audio.pause();
        this.isUnlocked = true;
      },
      (err: unknown) => {
        this.isUnlocked = false;
        throw err;
      },
    );
  }

  /** Nachricht in die Warteschlange: Nachrichten überlappen sich nie. */
  speak(req: VoiceRequest): Promise<PlayResult> {
    const run = this.queue.then(() => this.speakNow(req));
    this.queue = run.catch(() => undefined);
    return run;
  }

  stop(): void {
    this.audio?.pause();
    if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
  }

  private async speakNow(req: VoiceRequest): Promise<PlayResult> {
    if (!req.text || !req.text.trim()) return { via: "none", reason: "empty-text" };

    let reason = "unknown";
    try {
      const res = await fetch(this.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(req),
      });
      const type = res.headers.get("Content-Type") ?? "";
      if (res.ok && type.startsWith("audio/")) {
        const blob = await res.blob();
        await this.playBlob(blob);
        return {
          via: "elevenlabs",
          model: res.headers.get("X-Voice-Model") ?? undefined,
          mood: res.headers.get("X-Voice-Mood") ?? undefined,
        };
      }
      const info = (await res.json().catch(() => ({}))) as { reason?: string };
      reason = info.reason ?? `http-${res.status}`;
    } catch (err) {
      const name = (err as Error).name;
      if (name === "NotAllowedError") {
        // Nicht (mehr) freigeschaltet: Browser-TTS wäre ebenfalls blockiert → Knopf wieder zeigen.
        this.isUnlocked = false;
        return { via: "none", reason: "locked" };
      }
      reason = name || "network-error";
    }
    return this.speakBrowser(req, reason);
  }

  private playBlob(blob: Blob): Promise<void> {
    const audio = this.audio ?? new Audio();
    this.audio = audio;
    audio.setAttribute("playsinline", "");
    if (this.objectUrl) URL.revokeObjectURL(this.objectUrl);
    this.objectUrl = URL.createObjectURL(blob);
    audio.src = this.objectUrl;

    return new Promise<void>((resolve, reject) => {
      const done = () => {
        audio.removeEventListener("ended", done);
        audio.removeEventListener("error", fail);
        resolve();
      };
      const fail = () => {
        audio.removeEventListener("ended", done);
        audio.removeEventListener("error", fail);
        reject(new Error("audio-error"));
      };
      audio.addEventListener("ended", done);
      audio.addEventListener("error", fail);
      audio.play().catch((err) => {
        audio.removeEventListener("ended", done);
        audio.removeEventListener("error", fail);
        reject(err);
      });
    });
  }

  /** Fallback: Sprachausgabe des Browsers, Ton grob über Tempo/Tonhöhe. */
  speakBrowser(req: VoiceRequest, reason: string = "forced"): Promise<PlayResult> {
    if (typeof speechSynthesis === "undefined") {
      return Promise.resolve({ via: "none", reason: `${reason}; no-speech-synthesis` });
    }
    const u = new SpeechSynthesisUtterance(req.text);
    const lang = req.language ?? (typeof navigator !== "undefined" ? navigator.language : "de");
    u.lang = lang;
    const voice = speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang.toLowerCase().slice(0, 2)));
    if (voice) u.voice = voice;
    const tone = browserTone(req.emotion);
    u.rate = tone.rate;
    u.pitch = tone.pitch;

    return new Promise<PlayResult>((resolve) => {
      u.onend = () => resolve({ via: "browser", reason });
      u.onerror = (e) => resolve({ via: "none", reason: `${reason}; speech-${e.error}` });
      speechSynthesis.speak(u);
    });
  }
}

function browserTone(emotion?: string): { rate: number; pitch: number } {
  const e = (emotion ?? "").toLowerCase();
  if (/eilig|dringend|urgent|hurry|gestresst/.test(e)) return { rate: 1.15, pitch: 1.05 };
  if (/begeistert|aufgeregt|excited|fröhlich|happy/.test(e)) return { rate: 1.08, pitch: 1.15 };
  if (/traurig|enttäuscht|sad/.test(e)) return { rate: 0.9, pitch: 0.9 };
  if (/ernst|besorgt|serious|worried/.test(e)) return { rate: 0.95, pitch: 0.95 };
  if (/locker|entspannt|ruhig|calm|relaxed/.test(e)) return { rate: 0.97, pitch: 1 };
  return { rate: 1, pitch: 1 };
}

let silentUrl: string | null = null;

/** 0,1 s Stille als WAV, im Browser erzeugt (keine Datei, kein Netz). */
function silentWavUrl(): string {
  if (silentUrl) return silentUrl;
  const samples = 800; // 8 kHz, 8 Bit, mono
  const buf = new ArrayBuffer(44 + samples);
  const v = new DataView(buf);
  const ascii = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) v.setUint8(offset + i, s.charCodeAt(i));
  };
  ascii(0, "RIFF");
  v.setUint32(4, 36 + samples, true);
  ascii(8, "WAVE");
  ascii(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true);
  v.setUint32(28, 8000, true);
  v.setUint16(32, 1, true);
  v.setUint16(34, 8, true);
  ascii(36, "data");
  v.setUint32(40, samples, true);
  for (let i = 0; i < samples; i++) v.setUint8(44 + i, 128);
  silentUrl = URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
  return silentUrl;
}
