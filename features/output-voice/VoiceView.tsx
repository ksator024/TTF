"use client";
// output-voice · OutputView für die Registry: zeigt den Vorlesetext EINER Nachricht und liest sie vor.
// Neue Nachrichten kommen über LiveRefresh (Seite lädt neu → neue Karte, Rendering einmal auf dem
// Server). Jede Karte bleibt bei ihrer eigenen Nachricht (#132); vorgelesen wird über einen
// gemeinsamen Player, nach einmaligem „🔊 Ton aktivieren“.
import { useEffect, useState } from "react";
import type { Profile } from "@/core/contract";
import { getIntent, getProfile } from "@/core/data";
import type { OutputViewProps } from "@/core/registry/types";
import { VoiceOutput } from "./VoiceOutput";

export function VoiceView({ rendering, intent: given }: OutputViewProps) {
  const [senderId, setSenderId] = useState<string | null>(given?.senderId ?? null);
  const [sender, setSender] = useState<Profile | null>(null);

  // Intent nur laden, wenn die Seite ihn nicht mitgibt (für die Voice-ID des Absenders).
  useEffect(() => {
    if (given) return;
    let alive = true;
    getIntent(rendering.intentId)
      .then((i) => alive && i && setSenderId(i.senderId))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [given, rendering.intentId]);

  // Absender → Voice-ID. Ungültige/fehlende ID → Standardstimme (macht der Server).
  const from = given?.senderId ?? senderId;
  useEffect(() => {
    if (!from) return;
    let alive = true;
    getProfile(from)
      .then((s) => alive && setSender(s))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [from]);

  return (
    <section className="flex flex-col gap-3" lang={rendering.language} aria-label="Sprachausgabe">
      <p className="text-lg">{rendering.text}</p>
      <VoiceOutput rendering={rendering} sender={sender ?? undefined} />
    </section>
  );
}
