"use client";
// output-buttons · Anzeige: eine Zeile + Aktionsbuttons. Ein Tipp sendet die Antwort, ohne Modellaufruf.
import { useEffect, useState } from "react";
import type { Intent, Profile, RenderAction, Rendering, ReplyIntent } from "@/core/contract";
import { createReply, getIntent, getProfile } from "@/core/data";
import { Button, Chip, Icon, Skeleton } from "@/design/ui";
import { OriginalView } from "@/features/original-view/OriginalView";

type Props = {
  rendering: Rendering & { isFallback?: boolean };
  profile: Profile;
  intent?: Intent;
};

const TEXT = {
  de: {
    region: "Kurznachricht",
    unknown: "Unbekannt",
    fallback: "Original · nicht übersetzt",
    sent: "Gesendet",
    info: "Zur Info",
    failed: "Nicht gesendet. Nochmal tippen.",
    loading: "Nachricht lädt",
  },
  en: {
    region: "Short message",
    unknown: "Unknown",
    fallback: "Original · not translated",
    sent: "Sent",
    info: "FYI",
    failed: "Not sent. Tap again.",
    loading: "Message loading",
  },
};

export function ButtonsView({ rendering, profile, intent: given }: Props) {
  const t = /^en(-|$)/i.test(profile.language) ? TEXT.en : TEXT.de;
  const [intent, setIntent] = useState<Intent | null>(given ?? null);
  const [sender, setSender] = useState<Profile | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    const load = given ? Promise.resolve(given) : getIntent(rendering.intentId).catch(() => null);
    load.then(async (i) => {
      if (!alive) return;
      setIntent(i);
      if (i) {
        const s = await getProfile(i.senderId).catch(() => null);
        if (alive) setSender(s);
      }
    });
    return () => {
      alive = false;
    };
  }, [given, rendering.intentId]);

  // Optimistisch: Auswahl sofort zeigen, bei Fehler zurücknehmen.
  const answer = async (a: RenderAction) => {
    if (!intent || status !== "idle") return;
    setChosen(a.id);
    setStatus("sending");
    setError(null);
    try {
      const res = await fetch("/api/f/reply-intent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          intent,
          fromId: profile.id,
          original: { text: a.label, medium: "button", language: profile.language },
          answer: a.answer,
          optionId: a.optionId,
        }),
      });
      if (!res.ok) throw new Error(`reply-intent ${res.status}`);
      await createReply((await res.json()) as ReplyIntent);
      setStatus("sent");
    } catch (err) {
      console.warn("[output-buttons] Antwort fehlgeschlagen", err);
      setChosen(null);
      setStatus("idle");
      setError(t.failed);
    }
  };

  if (!intent) {
    return (
      <div role="status" aria-label={t.loading} className="flex items-center gap-3 rounded-xl border border-line bg-surface p-4">
        <Skeleton className="h-5 flex-1" />
        <Skeleton className="h-9 w-16 rounded-full" />
        <Skeleton className="h-9 w-16 rounded-full" />
      </div>
    );
  }

  const picked = rendering.actions.find((a) => a.id === chosen);
  // Ohne Live-Text nicht den ganzen Originalsatz zeigen, sondern die Fakten des Intents in einer Zeile.
  const line = rendering.isFallback ? [intent.topic, ...intent.context.map((c) => c.value)].join(" · ") : rendering.text;

  return (
    <section
      lang={rendering.language}
      aria-label={t.region}
      className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-3 pl-4 shadow-card"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <p className="min-w-0 flex-1 basis-56 text-[15px] leading-snug text-ink">
          <span className="font-semibold">{sender?.name ?? t.unknown}</span>
          <span aria-hidden className="mx-1.5 text-muted">·</span>
          {line}
        </p>

        {status === "sent" && picked ? (
          <Chip tone="accent" icon="check">
            {picked.label} · {t.sent}
          </Chip>
        ) : rendering.actions.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {rendering.actions.map((a, i) => (
              <Button
                key={a.id}
                size="sm"
                variant={i === 0 ? "primary" : "secondary"}
                loading={chosen === a.id && status === "sending"}
                disabled={status !== "idle" && chosen !== a.id}
                onClick={() => answer(a)}
              >
                {a.label}
              </Button>
            ))}
          </div>
        ) : (
          <Chip icon="info">{t.info}</Chip>
        )}
      </div>

      {(rendering.isFallback || error) && (
        <p className="flex flex-wrap items-center gap-2 text-[13px]">
          {rendering.isFallback && <Chip>{t.fallback}</Chip>}
          {error && (
            <span role="alert" className="inline-flex items-center gap-1 text-urgent">
              <Icon name="info" className="size-4" />
              {error}
            </span>
          )}
        </p>
      )}
      <OriginalView intent={intent} profile={profile} />
    </section>
  );
}
