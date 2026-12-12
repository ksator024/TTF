"use client";
// intent-extract · Intent-Karte: macht sichtbar, was verstanden wurde (Absender, /stage).
// Alle Felder des Intents + Emotion + Original. Rahmen aus dem Design-System.
import type { Intent, IntentKind } from "@/core/contract";
import { Chip, IntentCardShell, type IconName } from "@/design/ui";
import { OriginalView } from "@/features/original-view/OriginalView";

const TEXT = {
  de: {
    card: "Verstandene Absicht",
    kind: { yes_no: "Ja / Nein", choice: "Auswahl", info: "Info" } satisfies Record<IntentKind, string>,
    until: "Antwort bis",
    tone: "Ton",
    to: (n: number) => (n === 1 ? "an 1 Person" : `an ${n} Personen`),
    fallback: "Beispiel · nicht live erkannt",
  },
  en: {
    card: "Understood intent",
    kind: { yes_no: "Yes / No", choice: "Choice", info: "Info" } satisfies Record<IntentKind, string>,
    until: "Reply by",
    tone: "Tone",
    to: (n: number) => (n === 1 ? "to 1 person" : `to ${n} people`),
    fallback: "Example · not live",
  },
};

type Props = {
  intent: Intent;
  /** Sprache der Beschriftungen (BCP-47), Default Deutsch. */
  language?: string;
  /** Name des Absenders, falls bekannt. */
  senderName?: string;
  /** Größere Schrift für den Beamer. */
  size?: "md" | "lg";
  /** z. B. gerade neu eingetroffen. */
  highlight?: boolean;
  /** Zeit erst im Browser formatieren (vermeidet Zeitzonen-Sprung beim Hydrieren). */
  formatTime?: boolean;
};

const TIME = /^(wann|zeit|uhrzeit|beginn|start|when|time)$/i;
const DATE = /^(datum|tag|termin|date|day)$/i;
const PLACE = /^(wo|ort|raum|adresse|treffpunkt|where|place|room|location|address)$/i;
const PEOPLE = /^(wer|mit|teilnehmer|team|who|with|attendees|people)$/i;

function iconFor(label: string, value: string): IconName {
  const l = label.trim();
  if (TIME.test(l) || DATE.test(l)) return "clock";
  if (PLACE.test(l)) return "pin";
  if (PEOPLE.test(l)) return "people";
  if (/\b\d{1,2}:\d{2}\b/.test(value)) return "clock";
  return "dot";
}

export function IntentCard({ intent, language = "de", senderName, size = "md", highlight, formatTime = true }: Props) {
  const t = /^en(-|$)/i.test(language) ? TEXT.en : TEXT.de;
  const lg = size === "lg";
  const deadline =
    intent.deadline && formatTime && Number.isFinite(Date.parse(intent.deadline))
      ? new Date(intent.deadline).toLocaleString(language, { weekday: "short", hour: "2-digit", minute: "2-digit" })
      : undefined;
  const level = Math.round(Math.min(1, Math.max(0, intent.emotion.intensity)) * 4);

  return (
    <IntentCardShell
      aria-label={t.card}
      topic={intent.topic}
      medium={intent.original.medium}
      language={language}
      highlight={highlight}
      fallbackLabel={intent.isFallback ? t.fallback : undefined}
      footer={
        <div className="w-full">
          <OriginalView intent={intent} profile={{ language }} />
        </div>
      }
    >
      <p className="text-[13px] text-muted">
        {senderName && <span className="font-medium text-ink">{senderName} </span>}
        {t.to(intent.recipientIds.length)} · {t.kind[intent.kind]}
      </p>

      <p
        lang={intent.language}
        className={`text-balance font-semibold leading-snug tracking-tight text-ink ${lg ? "text-3xl" : "text-xl"}`}
      >
        {intent.summary}
      </p>

      {intent.options && intent.options.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label={t.kind.choice}>
          {intent.options.map((o) => (
            <li key={o.id}>
              <Chip tone="accent">{o.label}</Chip>
            </li>
          ))}
        </ul>
      )}

      {(intent.context.length > 0 || intent.deadline) && (
        <ul className="flex flex-wrap gap-2">
          {intent.context.map((c) => (
            <li key={`${c.label}-${c.value}`}>
              <Chip icon={iconFor(c.label, c.value)} title={c.label}>
                <span className="sr-only">{c.label}: </span>
                {c.value}
              </Chip>
            </li>
          ))}
          {intent.deadline && (
            <li>
              <Chip tone="urgent" icon="hourglass">
                {t.until} {deadline ?? ""}
              </Chip>
            </li>
          )}
        </ul>
      )}

      <p className="flex items-center gap-3 text-sm">
        <span className="text-muted">{t.tone}</span>
        <span className="font-medium text-ink">{intent.emotion.label}</span>
        <span
          className="ml-auto flex gap-1"
          role="meter"
          aria-label={t.tone}
          aria-valuemin={0}
          aria-valuemax={1}
          aria-valuenow={intent.emotion.intensity}
        >
          {[1, 2, 3, 4].map((i) => (
            <span key={i} className={`h-1.5 w-4 rounded-full ${i <= level ? "bg-accent" : "bg-surface-2"}`} />
          ))}
        </span>
      </p>
    </IntentCardShell>
  );
}
