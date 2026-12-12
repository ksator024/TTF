"use client";
// output-voice · OutputView für die Registry: zeigt den Vorlesetext, lädt den Absender (Voice-ID)
// und liest neue Nachrichten an dieses Profil live vor (nach einmaligem „🔊 Ton aktivieren“).
import { useEffect, useState } from "react";
import type { Intent, Profile, Rendering } from "@/core/contract";
import { getIntent, getProfile, onIntentFor } from "@/core/data";
import type { OutputViewProps } from "@/core/registry/types";
import { asSpeech, fallbackRendering } from "./speech";
import { VoiceOutput } from "./VoiceOutput";

/** Neuer Intent → Vorlesetext über render-message; scheitert das, wird das Original vorgelesen. */
async function renderForProfile(intent: Intent, profile: Profile): Promise<Rendering> {
  try {
    const res = await fetch("/api/f/render-message", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ intent, profile, situation: profile.situation }),
    });
    if (!res.ok) throw new Error(`render-message ${res.status}`);
    return asSpeech((await res.json()) as Rendering);
  } catch (err) {
    console.warn("[output-voice] render-message nicht verfügbar, lese Original vor", err);
    return fallbackRendering(intent, profile.id);
  }
}

export function VoiceView({ rendering: initial, profile, intent: given }: OutputViewProps) {
  /** Zuletzt live eingetroffene Nachricht; vorher das Rendering von der Seite. */
  const [live, setLive] = useState<Rendering | null>(null);
  const rendering = live ?? initial;
  const [intent, setIntent] = useState<Intent | null>(given ?? null);
  const [sender, setSender] = useState<Profile | null>(null);

  // Intent zum Rendering laden (falls nicht mitgegeben).
  useEffect(() => {
    if (intent?.id === rendering.intentId) return;
    let alive = true;
    getIntent(rendering.intentId)
      .then((i) => alive && setIntent(i))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [rendering.intentId, intent?.id]);

  // Absender → Voice-ID. Ungültige/fehlende ID → Standardstimme (macht der Server).
  const senderId = intent?.senderId;
  useEffect(() => {
    if (!senderId) return;
    let alive = true;
    getProfile(senderId)
      .then((s) => alive && setSender(s))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [senderId]);

  // Live: neue Nachricht an dieses Profil → rendern → VoiceOutput spielt sie automatisch ab.
  useEffect(() => {
    let off: (() => void) | undefined;
    const seen = new Set<string>();
    try {
      off = onIntentFor(profile.id, (i) => {
        if (seen.has(i.id)) return; // Updates desselben Intents nicht erneut vorlesen
        seen.add(i.id);
        void renderForProfile(i, profile).then((r) => {
          setIntent(i);
          setLive(r);
        });
      });
    } catch (err) {
      console.warn("[output-voice] Live-Updates nicht verfügbar", err);
    }
    return () => off?.();
  }, [profile]);

  return (
    <section className="flex flex-col gap-3" lang={rendering.language} aria-label="Sprachausgabe">
      <p className="text-lg">{rendering.text}</p>
      <VoiceOutput rendering={rendering} sender={sender ?? undefined} />
    </section>
  );
}
