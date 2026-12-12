"use client";
// output-visual · Anzeige: große Kernfrage, Fakten als Icon-Kacheln, große Antwort-Buttons. Wenig Text.
import { useEffect, useState } from "react";
import type { InputResult, Intent, Profile, RenderAction, Rendering, ReplyIntent } from "@/core/contract";
import { createReply, getIntent, getProfile } from "@/core/data";
import { GestureReply } from "@/features/input-gesture/GestureReply";
import { OriginalView } from "@/features/original-view/OriginalView";
import { Icon, iconFor } from "./icons";

type Props = {
  rendering: Rendering & { isFallback?: boolean };
  /** Empfänger, der die Karte sieht. */
  profile: Profile;
  /** Optional, sonst aus der Datenschicht geladen. */
  intent?: Intent;
};

const TEXT = {
  de: {
    card: "Nachricht als Karte",
    from: "Von",
    unknown: "Unbekannt",
    until: "bis",
    deadline: "Antwort bis",
    fallback: "Original · nicht übersetzt",
    sending: "Wird gesendet",
    sent: "Gesendet",
    failed: "Antwort nicht gesendet. Verbindung prüfen und nochmal tippen.",
    loading: "Nachricht lädt",
  },
  en: {
    card: "Message as a card",
    from: "From",
    unknown: "Unknown",
    until: "by",
    deadline: "Reply by",
    fallback: "Original · not translated",
    sending: "Sending",
    sent: "Sent",
    failed: "Reply not sent. Check your connection and tap again.",
    loading: "Message loading",
  },
};

const base = (lang: string) => lang.toLowerCase().split("-")[0];

type Status = "idle" | "sending" | "sent";

export function VisualCard({ rendering, profile, intent: given }: Props) {
  const t = base(profile.language) === "en" ? TEXT.en : TEXT.de;
  const [intent, setIntent] = useState<Intent | null>(given ?? null);
  const [sender, setSender] = useState<Profile | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  // Zeiten erst im Browser formatieren: Server (UTC) und Gerät haben verschiedene Zeitzonen.
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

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

  // Optimistisch: Auswahl sofort zeigen, bei Fehler zurücknehmen. true = gesendet.
  const send = async (input: InputResult & { optionId?: string }, chosenId: string | null): Promise<boolean> => {
    if (!intent || status !== "idle") return false;
    setChosen(chosenId);
    setStatus("sending");
    setError(null);
    try {
      const res = await fetch("/api/f/reply-intent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ intent, fromId: profile.id, ...input }),
      });
      if (!res.ok) throw new Error(`reply-intent ${res.status}`);
      await createReply((await res.json()) as ReplyIntent);
      setStatus("sent");
      return true;
    } catch (err) {
      console.warn("[output-visual] Antwort fehlgeschlagen", err);
      setChosen(null);
      setStatus("idle");
      setError(t.failed);
      return false;
    }
  };

  const answer = (a: RenderAction) =>
    send(
      { original: { text: a.label, medium: "button", language: profile.language }, answer: a.answer, optionId: a.optionId },
      a.id,
    );

  // Geste (#71): 👍/👎 markieren den passenden Button, ✋ („Später“) geht als Info ohne Button.
  const answerByGesture = (input: InputResult) =>
    send(input, rendering.actions.find((a) => a.answer === input.answer)?.id ?? null);

  if (!intent) return <Skeleton label={t.loading} />;

  // Gleiche Sprache → die knappe Kernfrage des Intents; sonst die übersetzte Karte aus render-message.
  const question = base(intent.language) === base(rendering.language) ? intent.summary : rendering.text;
  const fmt = (iso: string, opts: Intl.DateTimeFormatOptions) =>
    mounted ? new Date(iso).toLocaleString(profile.language, opts) : "";
  const soon = !!intent.deadline && mounted && new Date(intent.deadline).getTime() - Date.now() < 2 * 3600_000;
  const yesNo = rendering.actions.length === 2 && rendering.actions.every((a) => a.answer === "yes" || a.answer === "no");

  return (
    <article
      lang={rendering.language}
      aria-label={t.card}
      className="flex flex-col gap-7 rounded-xl border border-line bg-surface p-6 shadow-card sm:p-8"
    >
      <header className="flex items-center gap-3">
        <span
          aria-hidden
          className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft font-semibold text-accent"
        >
          {(sender?.name ?? "?").slice(0, 1).toUpperCase()}
        </span>
        <p className="min-w-0 flex-1 text-sm leading-tight">
          <span className="sr-only">{t.from} </span>
          <span className="block truncate font-medium text-ink">{sender?.name ?? t.unknown}</span>
          <span className="block min-h-[1.25em] text-muted">
            {fmt(intent.createdAt, { weekday: "short", hour: "2-digit", minute: "2-digit" })}
          </span>
        </p>
        <span className="max-w-[45%] truncate rounded-full bg-surface-2 px-3 py-1 text-xs text-muted" title={rendering.tone.label}>
          {rendering.tone.label}
        </span>
      </header>

      <div className="flex flex-col gap-3">
        <p className="flex items-center gap-2 text-sm font-medium text-accent">
          <span aria-hidden className="size-2 rounded-full bg-accent" />
          {intent.topic}
        </p>
        <h3 className="text-balance text-3xl font-semibold leading-[1.15] tracking-tight text-ink sm:text-4xl">
          {question}
        </h3>
        {rendering.isFallback && (
          <p className="w-fit rounded-full bg-surface-2 px-3 py-1 text-xs font-medium text-muted">{t.fallback}</p>
        )}
      </div>

      {(intent.context.length > 0 || intent.deadline) && (
        <ul className="grid grid-cols-2 gap-3 [&>li:last-child:nth-child(odd)]:col-span-2">
          {intent.context.map((c) => (
            <Fact key={`${c.label}-${c.value}`} icon={iconFor(c)} label={c.label} value={c.value} />
          ))}
          {intent.deadline && (
            <Fact
              icon="hourglass"
              label={t.deadline}
              value={`${t.until} ${fmt(intent.deadline, { weekday: "short", hour: "2-digit", minute: "2-digit" })}`}
              urgent={soon}
            />
          )}
        </ul>
      )}

      {rendering.actions.length > 0 && (
        <div className={yesNo ? "grid grid-cols-2 gap-3" : "grid gap-3 sm:grid-cols-2"}>
          {rendering.actions.map((a) => {
            const picked = chosen === a.id;
            const primary = picked || (yesNo && a.answer === "yes" && !chosen);
            return (
              <button
                key={a.id}
                type="button"
                onClick={() => answer(a)}
                disabled={status !== "idle" && !picked}
                aria-pressed={picked}
                aria-busy={picked && status === "sending"}
                className={[
                  "flex h-16 items-center justify-center gap-3 rounded-lg px-5 text-lg font-semibold",
                  "transition-[background-color,color,opacity] duration-[var(--dur-fast)] ease-[var(--ease)]",
                  primary
                    ? "bg-accent text-on-accent hover:opacity-90"
                    : "border border-line bg-surface-2 text-ink hover:border-muted",
                  chosen && !picked ? "opacity-40" : "",
                  picked ? "cursor-default" : "",
                  "disabled:cursor-default",
                ].join(" ")}
              >
                {yesNo && <Icon name={a.answer === "yes" ? "check" : "x"} className="size-7" />}
                {!yesNo && picked && <Icon name="check" className="size-6" />}
                <span>{a.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {yesNo && status !== "sent" && (
        <GestureReply
          language={profile.language}
          onAnswer={answerByGesture}
          showButtons={false}
          disabled={status !== "idle"}
        />
      )}

      <p aria-live="polite" className="-mt-3 min-h-[1.25rem] text-sm">
        {status === "sending" && <span className="text-muted">{t.sending} …</span>}
        {status === "sent" && (
          <span className="inline-flex items-center gap-1.5 font-medium text-accent">
            <Icon name="check" className="size-4" />
            {t.sent}
          </span>
        )}
        {error && (
          <span role="alert" className="text-urgent">
            {error}
          </span>
        )}
      </p>

      <div className="-mt-3 border-t border-line pt-4">
        <OriginalView intent={intent} profile={profile} />
      </div>
    </article>
  );
}

function Fact({
  icon,
  label,
  value,
  urgent = false,
}: {
  icon: Parameters<typeof Icon>[0]["name"];
  label: string;
  value: string;
  urgent?: boolean;
}) {
  return (
    <li className={`flex flex-col gap-3 rounded-lg p-4 ${urgent ? "bg-urgent-soft" : "bg-surface-2"}`}>
      <span
        className={`grid size-11 place-items-center rounded-full bg-surface ${urgent ? "text-urgent" : "text-accent"}`}
      >
        <Icon name={icon} />
      </span>
      <span className="sr-only">{label}: </span>
      <span className="min-h-[1.5em] text-xl font-semibold leading-tight text-ink">{value}</span>
    </li>
  );
}

function Skeleton({ label }: { label: string }) {
  const block = "rounded-md bg-surface-2 motion-safe:animate-pulse";
  return (
    <div
      role="status"
      aria-label={label}
      className="flex flex-col gap-7 rounded-xl border border-line bg-surface p-6 shadow-card sm:p-8"
    >
      <div className="flex items-center gap-3">
        <div className={`size-10 rounded-full ${block}`} />
        <div className={`h-4 w-28 ${block}`} />
      </div>
      <div className="flex flex-col gap-3">
        <div className={`h-4 w-24 ${block}`} />
        <div className={`h-9 w-11/12 ${block}`} />
        <div className={`h-9 w-2/3 ${block}`} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className={`h-28 rounded-lg ${block}`} />
        <div className={`h-28 rounded-lg ${block}`} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className={`h-16 rounded-lg ${block}`} />
        <div className={`h-16 rounded-lg ${block}`} />
      </div>
    </div>
  );
}
