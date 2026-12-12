"use client";
// output-voice · OutputAdapter-Komponente: zeigt einmal „🔊 Ton aktivieren“ und spielt danach
// jede neue Nachricht automatisch ab. Ungetestet, bis das Next.js-Gerüst von Core (A) steht.
import { useEffect, useRef, useState } from "react";
import { VoicePlayer, type PlayResult, type VoiceRequest } from "./client/player";

export type VoiceMessage = VoiceRequest & { id: string };

export function VoiceOutput({ message, endpoint }: { message: VoiceMessage | null; endpoint?: string }) {
  const playerRef = useRef<VoicePlayer | null>(null);
  if (!playerRef.current) playerRef.current = new VoicePlayer(endpoint);

  const [unlocked, setUnlocked] = useState(false);
  const [pending, setPending] = useState<VoiceMessage | null>(null);
  const [last, setLast] = useState<PlayResult | null>(null);
  const lastId = useRef<string | null>(null);

  const play = (m: VoiceMessage) => {
    playerRef.current!.speak(m).then((r) => {
      setLast(r);
      if (r.reason === "locked") {
        setUnlocked(false);
        setPending(m);
      }
    });
  };

  useEffect(() => {
    if (!message || message.id === lastId.current) return;
    lastId.current = message.id;
    if (playerRef.current!.unlocked) play(message);
    else setPending(message);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [message]);

  const activate = () => {
    // unlock() synchron im Tipp-Handler aufrufen – kein await davor.
    playerRef.current!.unlock().then(
      () => {
        setUnlocked(true);
        if (pending) {
          play(pending);
          setPending(null);
        }
      },
      () => setUnlocked(false),
    );
  };

  if (!unlocked) {
    return (
      <button type="button" onClick={activate} aria-label="Ton aktivieren">
        🔊 Ton aktivieren{pending ? " – neue Nachricht wartet" : ""}
      </button>
    );
  }
  return (
    <p aria-live="polite">
      🔊 Ton an
      {last?.via === "browser" ? " · Standardstimme (Fallback)" : ""}
    </p>
  );
}
