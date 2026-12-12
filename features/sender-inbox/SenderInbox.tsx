"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Intent, Profile, ReplyIntent } from "@/core/contract";
import { isFatalSpeechError, shouldShowSummary, summarize, voiceRequestPayload } from "./summary";
import { answers, sent, useLive } from "./useLive";
import styles from "./inbox.module.css";

type Viewer = { profile: Profile };
const isEnglish = (profile: Profile) => /^en\b/i.test(profile.language);

export function SenderInbox({ profile }: Viewer) {
  return <Inbox key={profile.id} profile={profile} />;
}

function Inbox({ profile }: Viewer) {
  const { data, failed, retry } = useLive(sent, profile.id);
  const [picked, pick] = useState("");
  const sender = data?.profiles.find(p => p.id === profile.id) ?? profile;
  const en = isEnglish(sender);
  const current = data?.intents.find(i => i.id === picked) ?? data?.intents[0];
  const title = en ? "Replies" : "Rückmeldungen";
  return (
    <section className={styles.inbox} aria-label={title} lang={en ? "en" : "de"}>
      <header className={styles.top}>
        <h2>{title}</h2>
        {data && data.intents.length > 1 && (
          <select aria-label={en ? "Sent message" : "Gesendete Nachricht"} value={current?.id}
            onChange={event => pick(event.target.value)}>
            {data.intents.map(i => (
              <option key={i.id} value={i.id}>
                {Number.isFinite(Date.parse(i.createdAt))
                  ? `${new Date(i.createdAt).toLocaleString(en ? "en-GB" : "de-AT", {
                      day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit",
                    })} · ${i.topic}`
                  : i.topic}
              </option>
            ))}
          </select>
        )}
      </header>
      {failed ? <Retry en={en} retry={retry} /> : !data ?
        <p role="status">{en ? "Loading…" : "Lädt …"}</p> : !current ?
        <p className={styles.muted}>{en ? "No messages sent yet." : "Noch keine Nachrichten gesendet."}</p> :
        <Thread key={current.id} profile={sender} intent={current} profiles={data.profiles} />}
    </section>
  );
}

function Retry({ en, retry }: { en: boolean; retry: () => void }) {
  return <p role="alert">
    {en ? "Could not load replies. " : "Laden fehlgeschlagen. "}
    <button className={styles.action} onClick={retry}>{en ? "Try again" : "Erneut versuchen"}</button>
  </p>;
}

function Thread({ profile, intent, profiles }: Viewer & { intent: Intent; profiles: Profile[] }) {
  const { data, failed, retry } = useLive(answers, intent.id);
  const en = isEnglish(profile);
  if (failed) return <Retry en={en} retry={retry} />;
  if (!data) return <p role="status">{en ? "Loading…" : "Lädt …"}</p>;

  const { rows, headline, pending } = summarize(intent, data, profiles, profile);
  const compact = profile.situation === "busy" || profile.situation === "meeting";
  const visual = !compact && profile.needs[0] === "visual";
  const audio = !compact && !visual && (profile.situation === "driving" || profile.needs[0] === "audio");
  const open = pending ? (en ? `${pending} pending` : `${pending} offen`) : "";
  const completed = rows.length - pending;
  const infoNotes = intent.kind === "info"
    ? rows.filter(r => r.reply?.answer === "info" && r.reply.summary).map(r => `${r.name}: ${r.reply!.summary}`).join(" ")
    : "";
  return (
    <article className={visual ? styles.visual : undefined}>
      {intent.isFallback && <small>{en ? "Fallback · original" : "Fallback · Original"}</small>}
      <h3 lang={intent.language}>{intent.summary}</h3>
      <div className={styles.summary} role="status" aria-atomic="true">
        <strong>{headline}</strong>
        {intent.kind !== "info" && rows.length > 0 && !compact && (
          <div className={styles.line}>
            <progress max={rows.length} value={completed} aria-label={en ? "Replies received" : "Eingegangene Antworten"} />
            <span>{open || (en ? "All replied" : "Alle geantwortet")}</span>
          </div>
        )}
        {compact && open && <span> · {open}</span>}
      </div>
      {audio && <ReadAloud text={[intent.summary, headline, open, infoNotes].filter(Boolean).join(" ")} en={en} profile={profile} />}
      {rows.length > 0 && (
        <details className={styles.people} key={compact ? "compact" : "regular"} open={!compact}>
          <summary>{intent.kind === "info" ? (en ? "Comments" : "Rückmeldungen") :
            `Team · ${completed}/${rows.length} ${en ? "replied" : "geantwortet"}`}</summary>
          <ul>
            {rows.map(({ id, name, reply }) => (
              <li key={id}>
                <span aria-hidden="true" className={styles.initial}>{Array.from(name)[0]?.toUpperCase()}</span>
                <div className={styles.content}>
                  <div className={styles.line}>
                    <b>{name}</b>
                    <span className={styles[reply?.answer ?? "muted"]}>{label(reply, intent, en)}</span>
                  </div>
                  {reply && (
                    <>
                      {shouldShowSummary(reply, profile, compact) && <p lang={intent.language}>{reply.summary}</p>}
                      <details className={styles.original}>
                        <summary>{en ? "Original reply" : "Originalantwort"}</summary>
                        <p lang={reply.original.language} dir="auto">{reply.original.text}</p>
                        {reply.emotion && <small>{reply.emotion.label} · {Math.round(reply.emotion.intensity * 100)} %</small>}
                        {reply.original.audioUrl && /^(https?:\/\/|blob:|data:audio\/|\/(?!\/))/i.test(reply.original.audioUrl) &&
                          <audio controls preload="none" src={reply.original.audioUrl} />}
                      </details>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </details>
      )}
    </article>
  );
}

function label(reply: ReplyIntent | undefined, intent: Intent, en: boolean) {
  switch (reply?.answer) {
    case "yes": return en ? "✓ Accepted" : "✓ Zugesagt";
    case "no": return en ? "Declined" : "Abgesagt";
    case "choice": return intent.options?.find(o => o.id === reply.optionId)?.label ?? (en ? "Unknown option" : "Unbekannte Option");
    case "counter": return reply.counterProposal || (en ? "Alternative" : "Gegenvorschlag");
    case "info": return en ? "Comment" : "Rückmeldung";
    default: return en ? "Pending" : "Offen";
  }
}

function ReadAloud({ text, en, profile }: { text: string; en: boolean; profile: Profile }) {
  const [state, setState] = useState<"idle" | "loading" | "playing" | "error">("idle");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const urlRef = useRef<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const cleanupMedia = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    }
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  }, []);

  useEffect(() => () => cleanupMedia(), [text, cleanupMedia]);

  function fallbackBrowser() {
    if (typeof window === "undefined" || !window.speechSynthesis) {
      setState("error");
      return;
    }
    window.speechSynthesis.cancel();
    const line = new SpeechSynthesisUtterance(text);
    line.lang = en ? "en-GB" : "de-AT";
    line.onend = () => setState("idle");
    line.onerror = (event) => {
      setState(isFatalSpeechError(event.error) ? "error" : "idle");
    };
    setState("playing");
    window.speechSynthesis.speak(line);
  }

  async function speak() {
    if (state === "loading" || state === "playing") {
      cleanupMedia();
      setState("idle");
      return;
    }
    cleanupMedia();
    setState("loading");
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const res = await fetch("/api/f/output-voice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(voiceRequestPayload(text, profile)),
        signal: controller.signal,
      });
      if (res.ok && (res.headers.get("content-type") ?? "").includes("audio/")) {
        const blob = await res.blob();
        if (controller.signal.aborted) return;
        const url = URL.createObjectURL(blob);
        urlRef.current = url;
        const audio = new Audio(url);
        audioRef.current = audio;
        audio.onended = () => {
          cleanupMedia();
          setState("idle");
        };
        audio.onerror = () => {
          cleanupMedia();
          fallbackBrowser();
        };
        await audio.play();
        setState("playing");
        return;
      }
      fallbackBrowser();
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
      fallbackBrowser();
    }
  }

  if (state === "error") return <small>{en ? "Audio unavailable" : "Vorlesen nicht verfügbar"}</small>;
  const buttonLabel = state === "loading"
    ? (en ? "Loading…" : "Lädt …")
    : state === "playing"
      ? (en ? "Stop" : "Stopp")
      : (en ? "Read aloud" : "Vorlesen");
  return <button type="button" className={styles.action} onClick={() => void speak()}>{buttonLabel}</button>;
}
