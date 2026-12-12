"use client";
// output-voice · Komponente: zeigt einmal „🔊 Ton aktivieren“ und spielt danach jedes neue
// Rendering automatisch ab (iPhone eingeschlossen).
import { useEffect, useRef, useState } from "react";
import type { Profile, Rendering } from "@/core/contract";
import { VoicePlayer, type PlayResult } from "./client/player";
import { toVoiceRequest } from "./speech";

type Props = {
  /** Neuestes Rendering mit medium "speech" für dieses Profil. */
  rendering: Rendering | null;
  /** Absender des Intents – liefert die Voice-ID. */
  sender?: Pick<Profile, "voiceId">;
  endpoint?: string;
};

export function VoiceOutput({ rendering, sender, endpoint }: Props) {
  const playerRef = useRef<VoicePlayer | null>(null);
  const startedKey = useRef<string | null>(null);
  const [unlocked, setUnlocked] = useState(false);
  const [playedKey, setPlayedKey] = useState<string | null>(null);
  const [last, setLast] = useState<PlayResult | null>(null);

  const key = rendering ? `${rendering.intentId}:${rendering.profileId}` : null;
  const getPlayer = () => (playerRef.current ??= new VoicePlayer(endpoint));

  const play = (r: Rendering, k: string) => {
    startedKey.current = k;
    getPlayer()
      .speak(toVoiceRequest(r, sender))
      .then((res) => {
        setLast(res);
        if (res.reason === "locked") {
          startedKey.current = null; // nach erneutem „Ton aktivieren“ nachholen
          setUnlocked(false);
        } else {
          setPlayedKey(k);
        }
      });
  };

  useEffect(() => {
    if (!rendering || !key || key === startedKey.current) return;
    if (getPlayer().unlocked) play(rendering, key);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rendering, key]);

  const activate = () => {
    // unlock() synchron im Tipp-Handler aufrufen – kein await davor (iOS).
    getPlayer()
      .unlock()
      .then(
        () => {
          setUnlocked(true);
          if (rendering && key && key !== startedKey.current) play(rendering, key);
        },
        () => setUnlocked(false),
      );
  };

  const waiting = key !== null && key !== playedKey;

  if (!unlocked) {
    return (
      <button type="button" onClick={activate} className="rounded-lg bg-blue-600 px-4 py-3 text-white">
        🔊 Ton aktivieren{waiting ? " – neue Nachricht wartet" : ""}
      </button>
    );
  }
  return (
    <p aria-live="polite" className="text-sm opacity-70" title={last?.via === "browser" ? last.reason : undefined}>
      🔊 Ton an{last?.via === "browser" ? " · Standardstimme (Fallback)" : ""}
    </p>
  );
}
