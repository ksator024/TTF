"use client";
// original-view · „Original“-Button für jede Ausgabe: Originalsatz, Übersetzung in
// Profilsprache und Original-Audio. Output-Features betten die Komponente unter ihrer
// Darstellung ein:  <OriginalView intent={intent} profile={profile} />
import { useEffect, useId, useState } from "react";
import type { Intent, Profile } from "@/core/contract";
import { baseLanguage, labels, type Translation } from "./lang";

type Props = {
  intent: Pick<Intent, "original" | "language" | "emotion">;
  /** Empfänger – bestimmt Zielsprache und Beschriftung. */
  profile: Pick<Profile, "language">;
  /** Standard: Registry-Route der Feature-API. */
  endpoint?: string;
  /** Sofort geöffnet anzeigen (z. B. auf der Bühne). */
  defaultOpen?: boolean;
};

type Result = { key: string; result: Translation | null };

export function OriginalView({ intent, profile, endpoint = "/api/f/original-view", defaultOpen = false }: Props) {
  const t = labels(profile.language);
  const panelId = useId();
  const [open, setOpen] = useState(defaultOpen);
  const [fetched, setFetched] = useState<Result | null>(null);
  const [attempt, setAttempt] = useState(0);
  const { original } = intent;
  const from = original.language ?? intent.language;
  const same = !!from && baseLanguage(from) === baseLanguage(profile.language);

  const key = JSON.stringify([original.text, from, profile.language, attempt]);
  const current = fetched?.key === key ? fetched : null;

  // Übersetzung erst beim ersten Öffnen holen (ein Aufruf, nicht pro Anzeige).
  useEffect(() => {
    if (!open || same || fetched?.key === key) return;
    const controller = new AbortController();
    fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: original.text, from, to: profile.language }),
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) throw new Error(String(res.status));
        setFetched({ key, result: (await res.json()) as Translation });
      })
      .catch(() => {
        if (!controller.signal.aborted) setFetched({ key, result: null });
      });
    return () => controller.abort();
  }, [open, same, fetched?.key, key, endpoint, original.text, from, profile.language]);

  return (
    <div className="mt-3" lang={t.ui} data-feature="original-view">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={panelId}
        className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-sm font-medium text-ink transition-colors duration-[var(--dur-fast)] hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        <span aria-hidden>{open ? "▾" : "▸"}</span>
        {open ? t.close : t.open}
      </button>

      {open && (
        <div id={panelId} className="mt-2 space-y-3 rounded-md border border-line bg-surface-2 p-3 text-ink">
          <figure>
            <figcaption className="mb-1 text-xs uppercase tracking-wide text-muted">
              {t.heading} · {t.medium[original.medium]}
              {from && ` · ${from}`}
            </figcaption>
            <blockquote lang={from} className="text-base leading-relaxed">
              „{original.text}“
            </blockquote>
            {intent.emotion.label && (
              <p className="mt-1 text-xs text-muted">
                {t.tone}: {intent.emotion.label}
              </p>
            )}
          </figure>

          <section aria-label={t.translation}>
            <h3 className="mb-1 text-xs uppercase tracking-wide text-muted">{t.translation}</h3>
            {same ? (
              <p className="text-sm text-muted">{t.same}</p>
            ) : current?.result?.translation ? (
              <p lang={current.result.language} className="text-base leading-relaxed">
                {current.result.translation}
              </p>
            ) : current ? (
              <p className="text-sm text-urgent" data-fallback="true">
                {t.noTranslation}{" "}
                <button type="button" className="underline" onClick={() => setAttempt((a) => a + 1)}>
                  {t.retry}
                </button>
              </p>
            ) : (
              <p className="text-sm text-muted" aria-live="polite">
                {t.translating}
              </p>
            )}
          </section>

          <section aria-label={t.audio}>
            <h3 className="mb-1 text-xs uppercase tracking-wide text-muted">{t.audio}</h3>
            {original.audioUrl ? (
              <audio controls preload="none" src={original.audioUrl} className="w-full">
                <a href={original.audioUrl}>{t.audio}</a>
              </audio>
            ) : (
              <p className="text-sm text-muted">{t.noAudio}</p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
