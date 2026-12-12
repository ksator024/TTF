"use client";
// output-voice · Komponente: zeigt einmal „Ton aktivieren“ und spielt danach jede neue
// Nachricht automatisch ab (iPhone eingeschlossen).
// Alle VoiceOutput-Instanzen einer Seite teilen sich einen Player (#132): einmal freischalten
// reicht, Nachrichten laufen nacheinander, und jede wird höchstens einmal automatisch vorgelesen.
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Profile, Rendering } from "@/core/contract";
import type { PlayResult } from "./client/player";
import { claimPlayback, notifyUnlock, releasePlayback, sharedPlayer, subscribeUnlock } from "./client/shared";
import { toVoiceRequest } from "./speech";
import { SpeakerIcon } from "./SpeakerIcon";

type Props = {
  /** Rendering mit medium "speech" für dieses Profil. */
  rendering: Rendering | null;
  /** Absender des Intents – liefert Voice-ID und optional den Namen für männlich/weiblich-Fallback. */
  sender?: Pick<Profile, "voiceId"> & Partial<Pick<Profile, "name">>;
  endpoint?: string;
};

export function VoiceOutput({ rendering, sender, endpoint }: Props) {
  const player = sharedPlayer(endpoint);
  const unlocked = useSyncExternalStore(
    subscribeUnlock,
    () => player.unlocked,
    () => false,
  );
  const [last, setLast] = useState<PlayResult | null>(null);
  const senderRef = useRef(sender);
  useEffect(() => {
    senderRef.current = sender;
  }, [sender]);

  const key = rendering ? `${rendering.intentId}:${rendering.profileId}` : null;

  const play = (r: Rendering, k: string) => {
    if (!claimPlayback(k)) return;
    player.speak(toVoiceRequest(r, senderRef.current)).then((res) => {
      setLast(res);
      if (res.reason === "locked") {
        releasePlayback(k); // nach erneutem „Ton aktivieren“ nachholen
        notifyUnlock();
      }
    });
  };

  // Neue Karte, während der Ton schon an ist (neue Nachricht nach Live-Refresh) → einmal vorlesen.
  // Karten, die schon vor dem Freischalten da waren, lesen nicht von selbst vor.
  useEffect(() => {
    if (rendering && key && player.unlocked) play(rendering, key);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const activate = () => {
    // unlock() synchron im Tipp-Handler aufrufen – kein await davor (iOS).
    player.unlock().then(
      () => {
        notifyUnlock();
        if (rendering && key) play(rendering, key);
      },
      () => notifyUnlock(),
    );
  };

  if (!unlocked) {
    return (
      <button type="button" onClick={activate} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-3 text-white">
        <SpeakerIcon /> Ton aktivieren
      </button>
    );
  }
  return (
    <p aria-live="polite" className="flex items-center gap-2 text-sm opacity-70" title={last?.via === "browser" ? last.reason : undefined}>
      <SpeakerIcon className="shrink-0" />
      <span>Ton an{last?.via === "browser" ? " · Standardstimme (Fallback)" : ""}</span>
    </p>
  );
}
