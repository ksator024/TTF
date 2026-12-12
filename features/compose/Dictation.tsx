"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { isRecordingSupported, SpeechRecorder, transcribe } from "@/features/input-speech/client/recorder";

const subscribeNothing = () => () => {};
const alwaysSupportedOnServer = () => true;

type Props = {
  language: string;
  disabled: boolean;
  onBusy: (busy: boolean) => void;
  onResult: (text: string, audio: Blob, language?: string) => void;
  onError: (message: string) => void;
};

function dictationError(err: unknown): string {
  const name = err instanceof Error ? err.name : "";
  const msg = err instanceof Error ? err.message : "";
  if (name === "NotAllowedError" || name === "PermissionDeniedError") {
    return "Mikrofonzugriff wurde verweigert. Bitte Erlaubnis erteilen oder Text tippen.";
  }
  if (msg === "empty-recording" || msg === "nothing-recognized") {
    return "Keine Sprache erkannt. Bitte erneut versuchen oder Text tippen.";
  }
  if (msg === "no-api-key") {
    return "Spracherkennung ist serverseitig nicht konfiguriert. Bitte Text tippen.";
  }
  return "Spracheingabe fehlgeschlagen. Prüfe das Mikrofon oder tippe deinen Text.";
}

export function Dictation({ language, disabled, onBusy, onResult, onError }: Props) {
  const active = useRef<{ recorder: SpeechRecorder; controller: AbortController } | null>(null);
  const supported = useSyncExternalStore(subscribeNothing, isRecordingSupported, alwaysSupportedOnServer);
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
      if (!signal.aborted) onResult(result.text, audio, result.language);
    } catch (err) {
      if (!signal.aborted) onError(dictationError(err));
    } finally {
      recorder.cancel();
      active.current = null;
      if (!signal.aborted) {
        setPhase("ready");
        onBusy(false);
      }
    }
  }

  if (!supported) {
    return <span title="Mikrofon erfordert HTTPS und einen unterstützten Browser">Diktat nicht verfügbar</span>;
  }

  return <button type="button" onClick={record} disabled={disabled || phase === "starting" || phase === "reading"}>
    {{ready: "Diktieren", starting: "Mikrofon öffnen …", recording: "Aufnahme beenden", reading: "Transkribiere …"}[phase]}
  </button>;
}
