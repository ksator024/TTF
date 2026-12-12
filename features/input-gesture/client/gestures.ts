// input-gesture · Webcam + MediaPipe Gesture Recognizer im Browser: 👍 / 👎 / ✋ → Antwort.
// Gesten, keine Gebärdensprache (DGS). Eine Geste zählt erst, wenn sie ~1 s gehalten wird.
//
// Keine statischen Imports außer Typen: dev/server.mjs biegt den dynamischen Import auf ein CDN um,
// damit die Testseite ohne Build läuft. In der App bündelt Next.js das npm-Paket.
import type { GestureRecognizer } from "@mediapipe/tasks-vision";

export type GestureKind = "thumbs_up" | "thumbs_down" | "open_palm";
export type GestureAnswer = "yes" | "no" | "info";

export const GESTURES: Record<GestureKind, { emoji: string; answer: GestureAnswer; category: string; de: string; en: string }> = {
  thumbs_up: { emoji: "👍", answer: "yes", category: "Thumb_Up", de: "Zusage", en: "Yes" },
  thumbs_down: { emoji: "👎", answer: "no", category: "Thumb_Down", de: "Absage", en: "No" },
  open_palm: { emoji: "✋", answer: "info", category: "Open_Palm", de: "Später", en: "Later" },
};

/** So lange muss eine Geste stabil erkannt werden. */
export const HOLD_MS = 900;
/** Mindest-Sicherheit von MediaPipe für eine Geste. */
const MIN_SCORE = 0.6;
/** Muss zur installierten Paketversion passen (package.json). */
const MEDIAPIPE_VERSION = "1.3.0";
const WASM_URL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MEDIAPIPE_VERSION}/wasm`;
const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task";

export function isCameraSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    window.isSecureContext &&
    !!navigator.mediaDevices &&
    typeof navigator.mediaDevices.getUserMedia === "function"
  );
}

let recognizer: Promise<GestureRecognizer> | null = null;

/** Lädt Modell + WASM einmal pro Seite (~8 MB beim ersten Mal, danach aus dem Browser-Cache). */
export function loadRecognizer(): Promise<GestureRecognizer> {
  if (recognizer) return recognizer;
  recognizer = (async () => {
    const vision = await import("@mediapipe/tasks-vision");
    const fileset = await vision.FilesetResolver.forVisionTasks(WASM_URL);
    const create = (delegate: "GPU" | "CPU") =>
      vision.GestureRecognizer.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: MODEL_URL, delegate },
        runningMode: "VIDEO",
        numHands: 1,
      });
    try {
      return await create("GPU");
    } catch {
      return await create("CPU"); // manche Geräte/Browser ohne WebGL2
    }
  })();
  recognizer.catch(() => {
    recognizer = null; // nächster Versuch lädt neu
  });
  return recognizer;
}

function toKind(category?: string): GestureKind | null {
  for (const [kind, g] of Object.entries(GESTURES) as Array<[GestureKind, (typeof GESTURES)[GestureKind]]>) {
    if (g.category === category) return kind;
  }
  return null;
}

/** Kamera an ein <video> hängen und auf eine gehaltene Geste warten. */
export class GestureWatcher {
  private video: HTMLVideoElement;
  private stream: MediaStream | null = null;
  private frame = 0;
  private stopped = false;

  constructor(video: HTMLVideoElement) {
    this.video = video;
  }

  /** Kamera starten (fragt beim ersten Mal nach Erlaubnis) und Modell laden. */
  async start(): Promise<void> {
    if (!isCameraSupported()) throw new Error("camera-not-supported");
    this.stopped = false;
    const model = loadRecognizer(); // parallel zur Kamera laden
    this.stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
      audio: false,
    });
    const v = this.video;
    v.muted = true;
    v.playsInline = true;
    v.setAttribute("playsinline", "");
    v.srcObject = this.stream;
    await v.play();
    await model;
  }

  /**
   * Erkennt laufend; `onFrame` bekommt die aktuelle Geste und den Halte-Fortschritt (0…1).
   * Endet mit der ersten Geste, die HOLD_MS lang stabil war.
   */
  async watch(onFrame?: (kind: GestureKind | null, progress: number) => void, signal?: AbortSignal): Promise<GestureKind> {
    const model = await loadRecognizer();
    return new Promise<GestureKind>((resolve, reject) => {
      let held: GestureKind | null = null;
      let since = 0;
      let lastTime = -1;

      const abort = () => {
        cancelAnimationFrame(this.frame);
        reject(new DOMException("Abgebrochen", "AbortError"));
      };
      if (signal?.aborted) return abort();
      signal?.addEventListener("abort", abort, { once: true });

      const tick = () => {
        if (this.stopped) return abort();
        const v = this.video;
        if (v.readyState >= 2 && v.currentTime !== lastTime) {
          lastTime = v.currentTime;
          const now = performance.now();
          const top = model.recognizeForVideo(v, now).gestures[0]?.[0];
          const kind = top && top.score >= MIN_SCORE ? toKind(top.categoryName) : null;
          if (kind !== held) {
            held = kind;
            since = now;
          }
          const progress = held ? Math.min(1, (now - since) / HOLD_MS) : 0;
          onFrame?.(held, progress);
          if (held && progress >= 1) {
            signal?.removeEventListener("abort", abort);
            resolve(held);
            return;
          }
        }
        this.frame = requestAnimationFrame(tick);
      };
      this.frame = requestAnimationFrame(tick);
    });
  }

  /** Kamera aus (Kontrolllampe aus). */
  stop(): void {
    this.stopped = true;
    cancelAnimationFrame(this.frame);
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.video.srcObject = null;
  }
}
