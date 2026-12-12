// input-speech · InputAdapter nach Core-Vertrag (@/core/contract). Läuft im Browser.
// capture() nimmt auf, bis stop() aufgerufen wird (zweites Tippen) oder 60 s um sind,
// transkribiert dann und lädt parallel das Original-Audio hoch.
//
// Eine Instanz reicht (siehe input.ts): Jeder capture()-Aufruf bekommt einen eigenen Recorder,
// stop() beendet die gerade laufende Aufnahme. Ein zweiter capture() während einer Aufnahme
// bricht die erste ab, damit das Mikro nie doppelt belegt ist.
import type { InputAdapter, InputResult, LanguageCode } from "@/core/contract";
import { uploadAudio } from "@/core/data";
import { SpeechRecorder, isRecordingSupported, transcribe } from "./client/recorder";

export type SpeechInputAdapter = InputAdapter & {
  /** Aufnahme beenden → capture() liefert danach das Ergebnis. */
  stop(): void;
  /** Läuft gerade eine Aufnahme? */
  readonly recording: boolean;
};

/** Hat der Adapter ein stop() (Sprache) – oder endet capture() von selbst (z. B. Geste)? */
export function isStoppable(adapter: InputAdapter): adapter is SpeechInputAdapter {
  return typeof (adapter as Partial<SpeechInputAdapter>).stop === "function";
}

const MESSAGES: Record<string, string> = {
  "recording-not-supported": "Mikro hier nicht verfügbar – bitte tippen.",
  NotAllowedError: "Mikrofon nicht erlaubt – bitte in den Browser-Einstellungen freigeben oder tippen.",
  NotFoundError: "Kein Mikrofon gefunden – bitte tippen.",
  "nothing-recognized": "Nichts verstanden – nochmal versuchen oder tippen.",
  "empty-recording": "Nichts aufgenommen – nochmal versuchen oder tippen.",
  "no-api-key": "Spracherkennung nicht eingerichtet – bitte tippen.",
  "audio-too-large": "Aufnahme zu lang – bitte kürzer sprechen oder tippen.",
};

/**
 * Fehler aus capture() → verständliche Meldung für die Oberfläche.
 * `null` bei Abbruch durch den Nutzer (nichts anzeigen).
 */
export function speechErrorMessage(err: unknown): string | null {
  const name = err instanceof Error ? err.name : "";
  const message = err instanceof Error ? err.message : "";
  if (name === "AbortError" || message === "cancelled") return null;
  if (name === "PermissionDeniedError") return MESSAGES.NotAllowedError;
  return MESSAGES[name] ?? MESSAGES[message] ?? "Spracherkennung fehlgeschlagen – bitte tippen.";
}

export function createSpeechInput(opts: { language?: LanguageCode; endpoint?: string } = {}): SpeechInputAdapter {
  let current: SpeechRecorder | null = null;

  return {
    id: "input-speech",
    medium: "speech",
    usage: ["intent", "reply"],

    isSupported: isRecordingSupported,

    get recording() {
      return !!current?.recording;
    },

    stop() {
      if (current?.recording) current.stop().catch(() => undefined);
    },

    /** Aus dem Tipp-Handler aufrufen (Mikro-Erlaubnis). Wirft bei Abbruch oder wenn nichts erkannt wurde. */
    async capture(signal?: AbortSignal): Promise<InputResult> {
      if (signal?.aborted) throw new DOMException("Abgebrochen", "AbortError");
      current?.cancel();
      const recorder = new SpeechRecorder();
      current = recorder;
      const onAbort = () => recorder.cancel();
      signal?.addEventListener("abort", onAbort, { once: true });

      try {
        await recorder.start();
        const { audio } = await recorder.done();

        // Parallel: Text erkennen und Original sichern. Upload darf scheitern, Text nicht.
        const [text, audioUrl] = await Promise.all([
          transcribe(audio, { endpoint: opts.endpoint, language: opts.language, signal }),
          uploadAudio(audio).catch((err: unknown) => {
            console.warn("[input-speech] Audio-Upload fehlgeschlagen", err);
            return undefined;
          }),
        ]);

        return {
          original: {
            text: text.text,
            audioUrl,
            medium: "speech",
            language: text.language ?? opts.language,
          },
        };
      } finally {
        signal?.removeEventListener("abort", onAbort);
        if (current === recorder) current = null;
      }
    },
  };
}
