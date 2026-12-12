"use client";
// intent-extract · Bühnen-Panel: die zuletzt gesendete Absicht als große Karte, live.
// Gibt es noch keine, zeigt es den Mock-Intent, klar als Demo-Daten markiert.
import { useEffect, useState } from "react";
import type { Intent, Profile } from "@/core/contract";
import { listIntents, onIntent } from "@/core/data";
import { mockIntent } from "@/core/mocks";
import { Chip, IntentCardSkeleton, Pane } from "@/design/ui";
import type { StagePanelProps } from "@/core/registry/types";
import { IntentCard } from "./IntentCard";

export function IntentStage({ profiles }: StagePanelProps) {
  const [intent, setIntent] = useState<Intent | null | undefined>(undefined);
  const [fresh, setFresh] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    let alive = true;
    // Datenschicht hängt (offline) → nach 4 s Demo-Daten statt ewigem Skelett.
    const slow = window.setTimeout(() => alive && setIntent((cur) => (cur === undefined ? null : cur)), 4000);
    listIntents(1)
      .then((xs) => alive && setIntent((cur) => cur ?? xs[0] ?? null))
      .catch(() => alive && setIntent((cur) => cur ?? null));
    const off = onIntent((i) => {
      setIntent(i);
      setFresh(true);
    });
    return () => {
      alive = false;
      window.clearTimeout(slow);
      off();
    };
  }, []);

  useEffect(() => {
    if (!fresh) return;
    const id = window.setTimeout(() => setFresh(false), 2400);
    return () => window.clearTimeout(id);
  }, [fresh, intent?.id]);

  const shown = intent ?? mockIntent;
  const demo = intent === null;
  const sender = profiles.find((p: Profile) => p.id === shown.senderId)?.name;

  return (
    <Pane variant="plain" title="So verstanden" aside={demo ? <Chip>Demo-Daten</Chip> : fresh ? <Chip tone="accent">Neu</Chip> : null}>
      {intent === undefined ? (
        <IntentCardSkeleton />
      ) : (
        <IntentCard intent={shown} senderName={sender} size="lg" highlight={fresh} formatTime={mounted} />
      )}
    </Pane>
  );
}
