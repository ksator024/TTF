"use client";
// Schritt „Stimme“: kurz vorlesen → ElevenLabs Instant Voice Clone → voiceId im Profil.
// Ein Klon nur auf Knopfdruck, kein automatischer Neuversuch (Credits).
import { useEffect, useRef, useState } from "react";
import type { LanguageCode } from "@/core/contract";

const MIN_SECONDS = 10;
const MAX_SECONDS = 60;

const SAMPLE: Record<string, string> = {
  de: "Hallo, ich bin's. Ich nehme gerade meine Stimme auf, damit meine Nachrichten künftig so klingen wie ich. Manchmal bin ich gut gelaunt, manchmal etwas in Eile – aber immer freundlich. Ich freue mich, von euch zu hören, egal ob per Text, Sprache oder Geste.",
  en: "Hi, it's me. I'm recording my voice so my messages will sound like me from now on. Sometimes I'm cheerful, sometimes a bit in a hurry – but always friendly. I'm happy to hear from you, whether by text, voice or gesture.",
};

type Phase = "idle" | "recording" | "recorded" | "uploading";

export function VoiceStep({
  name,
  language,
  busy,
  back,
  onDone,
}: {
  name: string;
  language: LanguageCode;
  busy: boolean;
  back: () => void;
  onDone: (voiceId?: string) => void;
}) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [seconds, setSeconds] = useState(0);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const rec = useRef<MediaRecorder | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const supported = typeof window !== "undefined" && "MediaRecorder" in window && !!navigator.mediaDevices;
  const text = SAMPLE[language] ?? SAMPLE.de;

  useEffect(
    () => () => {
      if (timer.current) clearInterval(timer.current);
      rec.current?.stream.getTracks().forEach((t) => t.stop());
    },
    [],
  );
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);

  async function start() {
    setNote(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm"].find((m) => MediaRecorder.isTypeSupported(m));
      const r = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const b = new Blob(chunks, { type: r.mimeType || "audio/webm" });
        setBlob(b);
        setUrl(URL.createObjectURL(b));
        setPhase("recorded");
      };
      rec.current = r;
      r.start();
      setSeconds(0);
      setPhase("recording");
      timer.current = setInterval(() => {
        setSeconds((s) => {
          if (s + 1 >= MAX_SECONDS) stop();
          return s + 1;
        });
      }, 1000);
    } catch {
      setNote("Kein Zugriff aufs Mikrofon. Du kannst den Schritt überspringen.");
    }
  }

  function stop() {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    if (rec.current?.state === "recording") rec.current.stop();
  }

  async function upload() {
    if (!blob) return;
    setPhase("uploading");
    setNote(null);
    try {
      const form = new FormData();
      form.append("audio", blob, "stimme");
      form.append("name", name);
      const res = await fetch("/api/f/profiles/voice", { method: "POST", body: form });
      const data = (await res.json()) as { voiceId?: string; fallback?: string; reason?: string; error?: string };
      if (data.voiceId) return onDone(data.voiceId);
      setNote(
        data.error
          ? `${data.error} Nimm bitte nochmal auf.`
          : `Stimmenprofil gerade nicht möglich (${data.reason ?? "unbekannt"}). Du bekommst die Standardstimme.`,
      );
      setPhase(data.error ? "recorded" : "idle");
      if (!data.error) setTimeout(() => onDone(undefined), 1500);
    } catch {
      setNote("Hochladen fehlgeschlagen. Nochmal versuchen oder überspringen.");
      setPhase("recorded");
    }
  }

  const tooShort = seconds < MIN_SECONDS;

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-2xl font-semibold">Dein Stimmenprofil</h2>
      <p className="text-muted">
        Lies den Text laut vor (mind. {MIN_SECONDS} s, besser 30 s). Daraus entsteht deine Stimme: Wer eine
        Sprachnachricht von dir bekommt, hört dich, auch übersetzt.
      </p>
      <blockquote className="rounded-2xl bg-surface-2 p-4 text-lg leading-relaxed">{text}</blockquote>

      {!supported ? (
        <p className="text-muted">Dieser Browser kann nicht aufnehmen.</p>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          {phase === "recording" ? (
            <button type="button" className="rounded-full bg-urgent px-5 py-2 font-medium text-white" onClick={stop}>
              ⏹ Stopp · {seconds} s
            </button>
          ) : (
            <button
              type="button"
              className="rounded-full border border-line px-5 py-2"
              disabled={phase === "uploading" || busy}
              onClick={start}
            >
              🎙 {blob ? "Neu aufnehmen" : "Aufnahme starten"}
            </button>
          )}
          {url && phase !== "recording" && <audio src={url} controls className="h-10" />}
        </div>
      )}
      {phase === "recorded" && tooShort && <p className="text-urgent">Etwas zu kurz, bitte mindestens {MIN_SECONDS} s.</p>}
      {note && <p className="text-muted">{note}</p>}

      <div className="flex flex-wrap gap-2">
        <button type="button" className="rounded-full border border-line px-4 py-2" onClick={back}>
          Zurück
        </button>
        <button
          type="button"
          className="rounded-full border border-line px-4 py-2"
          disabled={busy || phase === "uploading"}
          onClick={() => onDone(undefined)}
        >
          Überspringen (Standardstimme)
        </button>
        <button
          type="button"
          className="rounded-full bg-accent px-5 py-2 font-medium text-on-accent disabled:opacity-40"
          disabled={!blob || tooShort || phase !== "recorded" || busy}
          onClick={upload}
        >
          {phase === "uploading" ? "Stimme wird erstellt …" : "Stimmenprofil erstellen"}
        </button>
      </div>
    </section>
  );
}
