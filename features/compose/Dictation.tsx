"use client";

import { useEffect, useRef, useState } from "react";
import { SpeechRecorder, transcribe } from "@/features/input-speech/client/recorder";

type Props = {
  language: string;
  disabled: boolean;
  onBusy: (busy: boolean) => void;
  onResult: (text: string, audio: Blob) => void;
  onError: (message: string) => void;
};

export function Dictation({ language, disabled, onBusy, onResult, onError }: Props) {
  const active = useRef<{ recorder: SpeechRecorder; controller: AbortController } | null>(null);
  const [phase, setPhase] = useState<"ready" | "starting" | "recording" | "reading">("ready");

  useEffect(() => () => {
    active.current?.controller.abort();
    active.current?.recorder.cancel();
  }, []);

  async function record() {
    if (active.current) {
      if (phase === "recording") await active.current.recorder.stop().catch(() => undefined);
      return;
    }
    const recorder = new SpeechRecorder();
    const controller = new AbortController();
    const { signal } = controller;
    active.current = { recorder, controller };
    onBusy(true);
    onError("");
    setPhase("starting");
    try {
      await recorder.start();
      if (signal.aborted) return;
      setPhase("recording");
      const { audio } = await recorder.done();
      setPhase("reading");
      const result = await transcribe(audio, { language, signal });
      if (!signal.aborted) onResult(result.text, audio);
    } catch {
      if (!signal.aborted) onError("Spracheingabe fehlgeschlagen. Prüfe das Mikrofon oder tippe deinen Text.");
    } finally {
      recorder.cancel();
      active.current = null;
      if (!signal.aborted) {
        setPhase("ready");
        onBusy(false);
      }
    }
  }

  return <button type="button" onClick={record} disabled={disabled || phase === "starting" || phase === "reading"}>
    {{ready: "Diktieren", starting: "Mikrofon öffnen …", recording: "Aufnahme beenden", reading: "Transkribiere …"}[phase]}
  </button>;
}
