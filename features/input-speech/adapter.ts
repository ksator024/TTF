// input-speech · InputAdapter nach Core-Vertrag (@/core/contract).
// capture() nimmt auf, bis stop() aufgerufen wird (zweites Tippen) oder 60 s um sind,
// transkribiert dann und lädt parallel das Original-Audio hoch.
import type { InputAdapter, InputResult, LanguageCode } from "@/core/contract";
import { uploadAudio } from "@/core/data";
import { SpeechRecorder, isRecordingSupported, transcribe } from "./client/recorder";

export type SpeechInputAdapter = InputAdapter & {
  /** Aufnahme beenden → capture() liefert danach das Ergebnis. */
  stop(): void;
};

export function createSpeechInput(opts: { language?: LanguageCode; endpoint?: string } = {}): SpeechInputAdapter {
  const recorder = new SpeechRecorder();

  return {
    id: "input-speech",
    medium: "speech",
    usage: ["intent", "reply"],

    isSupported: isRecordingSupported,

    stop() {
      if (recorder.recording) recorder.stop().catch(() => undefined);
    },

    /** Aus dem Tipp-Handler aufrufen (Mikro-Erlaubnis). Wirft bei Abbruch oder wenn nichts erkannt wurde. */
    async capture(signal?: AbortSignal): Promise<InputResult> {
      if (signal?.aborted) throw new DOMException("Abgebrochen", "AbortError");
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
      }
    },
  };
}
