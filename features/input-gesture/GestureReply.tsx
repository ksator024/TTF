"use client";
// input-gesture · Antworten per Geste: Kamera-Vorschau, Halte-Anzeige, Buttons als Fallback.
import { useEffect, useRef, useState } from "react";
import type { InputResult, LanguageCode } from "@/core/contract";
import { parseFlags } from "@/core/registry/flags";
import { GESTURES, GestureWatcher, isCameraSupported, type GestureKind } from "./client/gestures";
import { gestureResult } from "./input";
import styles from "./gesture.module.css";

type Props = {
  /** Antwort senden; `false` zurückgeben, wenn es scheiterte (dann nochmal möglich). */
  onAnswer: (result: InputResult) => void | boolean | Promise<void | boolean>;
  language?: LanguageCode;
  /**
   * Eigene Buttons 👍/👎/✋ zeigen (Default). `false`, wenn die Ansicht schon Antwort-Buttons hat:
   * dann nur Kamera, und ohne Kamera/Flag wird nichts angezeigt – die Buttons der Ansicht bleiben.
   */
  showButtons?: boolean;
  /** z. B. während die Ansicht schon sendet oder geantwortet wurde. */
  disabled?: boolean;
};

/** Feature-Flag per URL (`?flags=input-gesture:off`) – Ausgabe-Ansichten bekommen die Flag-Liste nicht übergeben. */
function gestureFlagOff(): boolean {
  if (typeof window === "undefined") return false;
  return parseFlags(new URLSearchParams(window.location.search).get("flags"))["input-gesture"] === false;
}

type Phase = "off" | "loading" | "watching" | "sending" | "done";

const KINDS = Object.keys(GESTURES) as GestureKind[];

export function GestureReply({ onAnswer, language, showButtons = true, disabled = false }: Props) {
  const en = !!language && /^en\b/i.test(language);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const watcherRef = useRef<GestureWatcher | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [phase, setPhase] = useState<Phase>("off");
  const [current, setCurrent] = useState<GestureKind | null>(null);
  const [progress, setProgress] = useState(0);
  const [sent, setSent] = useState<GestureKind | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [camera, setCamera] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setCamera(isCameraSupported() && !gestureFlagOff()), 0);
    return () => clearTimeout(id);
  }, []);

  useEffect(
    () => () => {
      abortRef.current?.abort();
      watcherRef.current?.stop();
    },
    [],
  );

  const stopCamera = () => {
    abortRef.current?.abort();
    watcherRef.current?.stop();
    setCurrent(null);
    setProgress(0);
  };

  const submit = async (kind: GestureKind, viaButton: boolean) => {
    stopCamera();
    setPhase("sending");
    const result = gestureResult(kind, language);
    if (viaButton) result.original.medium = "button";
    const ok = await onAnswer(result);
    if (ok === false) {
      // Eingebettet zeigt die Ansicht ihre eigene Fehlermeldung.
      if (showButtons) setError(en ? "Could not send – try again." : "Senden fehlgeschlagen – nochmal versuchen.");
      setPhase("off");
      return;
    }
    setSent(kind);
    setPhase("done");
  };

  const startCamera = async () => {
    if (!videoRef.current) return;
    setError(null);
    setPhase("loading");
    const watcher = (watcherRef.current ??= new GestureWatcher(videoRef.current));
    const abort = new AbortController();
    abortRef.current = abort;
    try {
      await watcher.start();
      setPhase("watching");
      const kind = await watcher.watch((k, p) => {
        setCurrent(k);
        setProgress(p);
      }, abort.signal);
      await submit(kind, false);
    } catch (err) {
      watcher.stop();
      const name = (err as Error).name;
      if (name === "AbortError") return;
      setError(
        name === "NotAllowedError"
          ? en ? "Camera not allowed – use the buttons." : "Kamera nicht erlaubt – bitte die Buttons nutzen."
          : en ? "Camera/recognition unavailable – use the buttons." : "Kamera/Erkennung nicht verfügbar – bitte die Buttons nutzen.",
      );
      setPhase("off");
    }
  };

  // Eingebettet ohne eigene Buttons: die Ansicht zeigt Status und Buttons selbst.
  if (!showButtons && (!camera || phase === "done")) return null;

  if (phase === "done" && sent) {
    const g = GESTURES[sent];
    return (
      <p className={styles.done} role="status">
        <span aria-hidden>{g.emoji}</span> {en ? g.en : g.de} · {en ? "sent" : "gesendet"} ✓
      </p>
    );
  }

  const active = phase === "loading" || phase === "watching";

  return (
    <div className={styles.box}>
      <div className={styles.stage} hidden={!active}>
        <video ref={videoRef} className={styles.video} muted playsInline aria-label={en ? "Camera" : "Kamera"} />
        <div className={styles.overlay} aria-live="polite">
          {phase === "loading" && <span>{en ? "Starting camera …" : "Kamera startet …"}</span>}
          {phase === "watching" && (
            <>
              <span className={styles.emoji} aria-hidden>
                {current ? GESTURES[current].emoji : "🤚"}
              </span>
              <span>
                {current
                  ? `${en ? GESTURES[current].en : GESTURES[current].de} – ${en ? "hold" : "halten"}`
                  : en ? "Show 👍 · 👎 · ✋" : "Zeig 👍 · 👎 · ✋"}
              </span>
              <progress max={1} value={progress} className={styles.progress} />
            </>
          )}
        </div>
      </div>

      <div className={styles.row}>
        {camera && !active && (
          <button type="button" onClick={startCamera} disabled={phase === "sending" || disabled} className={styles.primary}>
            📷 {en ? "Answer with a gesture" : "Mit Geste antworten"}
          </button>
        )}
        {active && (
          <button type="button" onClick={() => { stopCamera(); setPhase("off"); }} className={styles.secondary}>
            {en ? "Stop camera" : "Kamera aus"}
          </button>
        )}
      </div>

      {showButtons && (
        <div className={styles.row} role="group" aria-label={en ? "Answer" : "Antwort"}>
          {KINDS.map((k) => (
            <button key={k} type="button" onClick={() => submit(k, true)} disabled={phase === "sending" || disabled} className={styles.choice}>
              <span aria-hidden>{GESTURES[k].emoji}</span> {en ? GESTURES[k].en : GESTURES[k].de}
            </button>
          ))}
        </div>
      )}
      {error && <p role="alert" className={styles.error}>{error}</p>}
    </div>
  );
}
