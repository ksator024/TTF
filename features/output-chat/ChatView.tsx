"use client";
// output-chat · Anzeige: ausführliche Chat-Bubble in Profilsprache + Antwortfeld (tippen oder sprechen).
import { useEffect, useState } from "react";
import type { InputResult, Intent, Profile, RenderAction, Rendering, ReplyIntent } from "@/core/contract";
import { createReply, getIntent, getProfile } from "@/core/data";
import { SpeechInputField } from "@/features/input-speech/SpeechInputField";
import { OriginalView } from "@/features/original-view/OriginalView";
import styles from "./chat.module.css";

type Props = {
  rendering: Rendering & { isFallback?: boolean };
  /** Empfänger, der die Nachricht liest. */
  profile: Profile;
  /** Optional, sonst aus der Datenschicht geladen. */
  intent?: Intent;
};

const TEXT = {
  de: {
    from: "Nachricht von",
    unknown: "Unbekannt",
    deadline: "Antwort bis",
    tone: "Ton",
    fallback: "Original · nicht übersetzt",
    reply: "Antworten …",
    send: "Senden",
    sending: "Wird gesendet …",
    sent: "Gesendet",
    failed: "Antwort konnte nicht gesendet werden – bitte nochmal versuchen.",
    noIntent: "Antworten geht erst, wenn die Nachricht gespeichert ist.",
  },
  en: {
    from: "Message from",
    unknown: "Unknown",
    deadline: "Reply by",
    tone: "Tone",
    fallback: "Original · not translated",
    reply: "Reply …",
    send: "Send",
    sending: "Sending …",
    sent: "Sent",
    failed: "Could not send your reply – please try again.",
    noIntent: "Replying works once the message is saved.",
  },
};

export function ChatView({ rendering, profile, intent: given }: Props) {
  const t = /^en\b/i.test(profile.language) ? TEXT.en : TEXT.de;
  const [intent, setIntent] = useState<Intent | null>(given ?? null);
  const [sender, setSender] = useState<Profile | null>(null);
  const [replies, setReplies] = useState<ReplyIntent[]>([]);
  const [busy, setBusy] = useState(false);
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

  /** true = gesendet und gespeichert, false = fehlgeschlagen (Eingabe bleibt stehen). */
  const send = async (input: InputResult & { optionId?: string }): Promise<boolean> => {
    if (!intent || busy) return false;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/f/reply-intent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ intent, fromId: profile.id, ...input }),
      });
      if (!res.ok) throw new Error(`reply-intent ${res.status}`);
      const reply = (await res.json()) as ReplyIntent;
      const saved = await createReply(reply);
      setReplies((xs) => [...xs, saved]);
      return true;
    } catch (err) {
      console.warn("[output-chat] Antwort fehlgeschlagen", err);
      setError(t.failed);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const onAction = (a: RenderAction) =>
    send({ original: { text: a.label, medium: "button", language: profile.language }, answer: a.answer, optionId: a.optionId });

  const when = (iso: string) =>
    new Date(iso).toLocaleString(profile.language, { weekday: "short", hour: "2-digit", minute: "2-digit" });

  return (
    <section className={styles.chat} lang={rendering.language} aria-label={t.from}>
      <div className={styles.row}>
        <span className={styles.avatar} aria-hidden>
          {(sender?.name ?? "?").slice(0, 1).toUpperCase()}
        </span>
        <div className={styles.bubble}>
          <p className={styles.meta}>
            {t.from} <strong>{sender?.name ?? t.unknown}</strong>
            {intent && <> · {when(intent.createdAt)}</>}
          </p>
          {rendering.isFallback && <p className={styles.badge}>{t.fallback}</p>}
          <p className={styles.text}>{rendering.text}</p>

          {intent && intent.context.length > 0 && (
            <ul className={styles.details}>
              {intent.context.map((c) => (
                <li key={`${c.label}-${c.value}`}>
                  {c.icon && <span aria-hidden>{c.icon} </span>}
                  <span className={styles.label}>{c.label}:</span> {c.value}
                </li>
              ))}
            </ul>
          )}
          <p className={styles.meta}>
            {intent?.deadline && (
              <>
                {t.deadline} <strong>{when(intent.deadline)}</strong> ·{" "}
              </>
            )}
            {t.tone}: {rendering.tone.label}
          </p>
          {intent && <OriginalView intent={intent} profile={profile} />}
        </div>
      </div>

      {replies.map((r) => (
        <div key={r.id} className={`${styles.row} ${styles.mine}`}>
          <div className={`${styles.bubble} ${styles.own}`}>
            <p className={styles.text}>{r.original.text}</p>
            <p className={styles.meta}>
              ✓ {t.sent}
              {r.summary ? ` · ${r.summary}` : ""}
            </p>
          </div>
        </div>
      ))}

      {rendering.actions.length > 0 && (
        <div className={styles.actions}>
          {rendering.actions.map((a) => (
            <button key={a.id} type="button" onClick={() => onAction(a)} disabled={!intent || busy} className={styles.action}>
              {a.label}
            </button>
          ))}
        </div>
      )}

      {intent ? (
        <SpeechInputField
          onSubmit={send}
          language={profile.language}
          placeholder={t.reply}
          submitLabel={busy ? t.sending : t.send}
        />
      ) : (
        <p className={styles.meta}>{t.noIntent}</p>
      )}
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
    </section>
  );
}
