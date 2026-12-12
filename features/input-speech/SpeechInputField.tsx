"use client";
// input-speech · Eingabefeld: Textfeld (funktioniert immer) + 🎤-Button.
// Antippen → sprechen → nochmal antippen → erkannter Text landet im Feld und kann bearbeitet werden.
import { useEffect, useRef, useState } from "react";
import type { InputResult, LanguageCode } from "@/core/contract";
import { uploadAudio } from "@/core/data";
import { SpeechRecorder, isRecordingSupported, transcribe } from "./client/recorder";

type Phase = "idle" | "recording" | "transcribing";

type Props = {
  /** `false` zurückgeben (auch als Promise), wenn das Senden scheiterte → Text bleibt im Feld. */
  onSubmit: (result: InputResult) => void | boolean | Promise<void | boolean>;
  /** Sprache des Sprechers, verbessert die Erkennung; leer = automatisch. */
  language?: LanguageCode;
  placeholder?: string;
  submitLabel?: string;
  endpoint?: string;
};

const ERRORS: Record<string, string> = {
  "recording-not-supported": "Mikro hier nicht verfügbar – bitte tippen.",
  NotAllowedError: "Mikrofon nicht erlaubt – bitte in den Browser-Einstellungen freigeben oder tippen.",
  "nothing-recognized": "Nichts verstanden – nochmal versuchen oder tippen.",
  "no-api-key": "Spracherkennung nicht eingerichtet – bitte tippen.",
};

export function SpeechInputField({ onSubmit, language, placeholder, submitLabel = "Senden", endpoint }: Props) {
  const recorderRef = useRef<SpeechRecorder | null>(null);
  const audioRef = useRef<Blob | null>(null);
  const audioUrlRef = useRef<string | undefined>(undefined);
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [micAvailable, setMicAvailable] = useState(false);

  // Erst im Browser prüfen (SSR kennt kein Mikro).
  useEffect(() => {
    const id = setTimeout(() => setMicAvailable(isRecordingSupported()), 0);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    if (phase !== "recording") return;
    const started = Date.now();
    const id = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 250);
    return () => clearInterval(id);
  }, [phase]);

  useEffect(() => () => recorderRef.current?.cancel(), []);

  const startRecording = async () => {
    setError(null);
    setSeconds(0);
    const recorder = (recorderRef.current ??= new SpeechRecorder());
    try {
      await recorder.start();
      setPhase("recording");
      const { audio } = await recorder.done();
      setPhase("transcribing");
      audioRef.current = audio; // erst beim Senden hochladen
      audioUrlRef.current = undefined;
      const result = await transcribe(audio, { endpoint, language });
      setText((prev) => (prev.trim() ? `${prev.trim()} ${result.text}` : result.text));
    } catch (err) {
      const key = (err as Error).name === "NotAllowedError" ? "NotAllowedError" : (err as Error).message;
      if (key !== "cancelled") setError(ERRORS[key] ?? "Spracherkennung fehlgeschlagen – bitte tippen.");
    } finally {
      setPhase("idle");
    }
  };

  const toggleMic = () => {
    if (phase === "recording") recorderRef.current?.stop().catch(() => undefined);
    else if (phase === "idle") void startRecording();
  };

  const submit = async () => {
    const value = text.trim();
    if (!value || submitting) return;
    setSubmitting(true);
    try {
      // Original sichern (nur einmal, auch bei erneutem Versuch); scheitert der Upload, geht die Nachricht trotzdem raus.
      if (audioRef.current && !audioUrlRef.current) {
        audioUrlRef.current = await uploadAudio(audioRef.current).catch(() => undefined);
      }
      const audioUrl = audioUrlRef.current;
      const ok = await onSubmit({ original: { text: value, audioUrl, medium: audioUrl ? "speech" : "text", language } });
      if (ok === false) return; // Text bleibt stehen → nochmal senden
      setText("");
      audioRef.current = null;
      audioUrlRef.current = undefined;
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-end gap-2">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={placeholder ?? "Sprechen oder tippen …"}
          rows={3}
          className="min-h-20 flex-1 rounded-md border border-line bg-surface p-3 text-ink"
        />
        {micAvailable && (
          <button
            type="button"
            onClick={toggleMic}
            disabled={phase === "transcribing"}
            aria-pressed={phase === "recording"}
            aria-label={phase === "recording" ? "Aufnahme beenden" : "Spracheingabe starten"}
            className={`h-14 w-14 shrink-0 rounded-full text-2xl ${
              phase === "recording" ? "bg-urgent text-on-accent" : "bg-accent text-on-accent"
            } disabled:opacity-50`}
          >
            {phase === "recording" ? "■" : phase === "transcribing" ? "…" : "🎤"}
          </button>
        )}
      </div>
      <div className="flex items-center justify-between gap-2 text-sm text-muted" aria-live="polite">
        <span>
          {phase === "recording" && `Aufnahme läuft · ${seconds}s – nochmal tippen zum Beenden`}
          {phase === "transcribing" && "Wird erkannt …"}
          {phase === "idle" && error}
        </span>
        <button
          type="button"
          onClick={submit}
          disabled={!text.trim() || phase !== "idle" || submitting}
          className="rounded-md bg-accent px-4 py-2 text-on-accent disabled:opacity-50"
        >
          {submitLabel}
        </button>
      </div>
    </div>
  );
}
