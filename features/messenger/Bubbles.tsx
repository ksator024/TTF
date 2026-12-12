"use client";
// messenger · Blasen: eingehend (je nach Darstellung Zeile+Antworten, Sprachnachricht, Entscheidungskarte, Text),
// ausgehend (mit Nachricht-Info „So kam es an“), Antworten.
import { useEffect, useMemo, useRef, useState } from "react";
import type { InputResult, Intent, Profile, RenderAction, ReplyIntent } from "@/core/contract";
import { cx } from "@/design/ui";
import { GestureReply } from "@/features/input-gesture/GestureReply";
import { toVoiceRequest } from "@/features/output-voice/speech";
import { MIcon } from "./icons";
import { firstName, initials, localizeActions, replyText, time } from "./model";
import { playVoice, stopVoice, unlockVoice, voiceUnlocked } from "./voice";
import type { MessengerApi, Pending, Shown } from "./useMessenger";

const BUBBLE_IN = "rounded-[20px_20px_20px_6px] border border-line bg-surface";
const BUBBLE_OUT = "rounded-[20px_20px_6px_20px] bg-accent text-on-accent";
const PRESS = "transition-[background-color,transform,opacity] duration-[var(--dur-fast)] ease-[var(--ease)] active:scale-[.97]";

export function Avatar({ name, group, size = 50, tone = "neutral" }: { name: string; group?: boolean; size?: number; tone?: "neutral" | "accent" }) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        "inline-flex flex-none items-center justify-center font-semibold tracking-[.01em]",
        group ? "rounded-[12px]" : "rounded-full",
        tone === "accent" ? "bg-accent-soft text-accent" : "bg-surface-2 text-ink",
      )}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.34) }}
    >
      {initials(name)}
    </span>
  );
}

const langName = (code: string) => {
  try {
    return new Intl.DisplayNames(["de"], { type: "language" }).of(code.split("-")[0]) ?? code;
  } catch {
    return code;
  }
};
const base = (l?: string) => (l ?? "").split("-")[0].toLowerCase();

function deadlineText(iso?: string) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const t = d.toLocaleTimeString("de-AT", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Vienna" });
  const same = d.toDateString() === new Date().toDateString();
  return same ? `bis ${t}` : `bis ${d.toLocaleDateString("de-AT", { weekday: "short", timeZone: "Europe/Vienna" })}, ${t}`;
}

/** Leiser Hinweis in der Blase: was Meant mit der Nachricht gemacht hat. */
function hintFor(r: Shown, intent: Intent): string | null {
  if (r.isFallback || intent.isFallback) return "Original";
  if (base(r.language) && base(intent.original.language ?? intent.language) && base(r.language) !== base(intent.original.language ?? intent.language)) {
    return "übersetzt";
  }
  if (r.text.length < intent.original.text.length * 0.8) return "gekürzt";
  return null;
}

function Meta({ children, onAccent }: { children: React.ReactNode; onAccent?: boolean }) {
  return (
    <span className={cx("float-right mt-1.5 -mb-1 ml-2.5 inline-flex items-center gap-1 text-[11px] leading-4", onAccent ? "opacity-85" : "text-muted")}>
      {children}
    </span>
  );
}

function OriginalPanel({ intent }: { intent: Intent }) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const url = intent.original.audioUrl;
  const toggle = () => {
    if (!url) return;
    if (!audio.current) {
      audio.current = new Audio(url);
      audio.current.onended = () => setPlaying(false);
    }
    if (playing) {
      audio.current.pause();
      setPlaying(false);
    } else {
      void audio.current.play().then(() => setPlaying(true), () => setPlaying(false));
    }
  };
  useEffect(() => () => audio.current?.pause(), []);
  return (
    <span className="mt-2 flex flex-col gap-2 border-t border-line pt-2">
      {url && (
        <span className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggle();
            }}
            aria-label={playing ? "Original anhalten" : "Original anhören"}
            className={cx("flex h-[30px] w-[30px] items-center justify-center rounded-full bg-accent text-on-accent", PRESS)}
          >
            <MIcon name={playing ? "pause" : "play"} size={14} />
          </button>
          <span className="text-[13px] text-muted">Originalaufnahme</span>
        </span>
      )}
      <span className="text-[15px] leading-[21px]">{intent.original.text}</span>
    </span>
  );
}

function Skeleton() {
  return (
    <div role="status" aria-label="Nachricht wird vorbereitet" className={cx(BUBBLE_IN, "flex w-[240px] flex-col gap-2 px-3 py-3")}>
      <span className="h-3 w-[85%] animate-pulse rounded-full bg-surface-2 motion-reduce:animate-none" />
      <span className="h-3 w-[60%] animate-pulse rounded-full bg-surface-2 motion-reduce:animate-none" />
    </div>
  );
}

function Answered({ text }: { text: string }) {
  return (
    <span className="flex h-10 items-center gap-2 rounded-[12px] bg-accent-soft px-3 text-[15px] font-semibold text-accent">
      <MIcon name="check" size={18} />
      {text}
    </span>
  );
}

function Actions({
  actions,
  compact,
  onPick,
}: {
  actions: RenderAction[];
  compact?: boolean;
  onPick: (a: RenderAction) => void;
}) {
  return (
    <span className="flex gap-2">
      {actions.slice(0, 3).map((a, idx) => (
        <button
          key={a.id}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onPick(a);
          }}
          className={cx(
            "flex-1 rounded-[12px] px-3 text-[15px]",
            compact ? "h-9" : "h-10",
            idx === 0 ? "bg-accent font-semibold text-on-accent" : "bg-surface-2 font-medium text-ink",
            PRESS,
          )}
        >
          {a.label}
        </button>
      ))}
    </span>
  );
}

/* ---------- Sprachnachricht ---------- */

const autoPlayed = new Set<string>();

function bars(seed: string, n = 26) {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return Array.from({ length: n }, (_, i) => {
    h = (h * 1103515245 + 12345 + i) >>> 0;
    return 6 + (h % 20);
  });
}

function VoiceBubble({
  intent,
  rendering,
  sender,
  hint,
  mine,
  onPick,
  failed,
  viewerLanguage,
}: {
  intent: Intent;
  rendering: Shown;
  sender?: Profile;
  hint: string | null;
  mine?: ReplyIntent;
  onPick?: (a: RenderAction) => void;
  failed?: React.ReactNode;
  viewerLanguage?: string;
}) {
  const [state, setState] = useState<"idle" | "loading" | "playing">("idle");
  const [showText, setShowText] = useState(false);
  const heights = useMemo(() => bars(intent.id), [intent.id]);
  const seconds = Math.max(2, Math.round(rendering.text.length / (base(rendering.language) === "ja" ? 7 : 14)));

  const run = () => {
    setState("loading");
    const t = window.setTimeout(() => setState((s) => (s === "loading" ? "playing" : s)), 700);
    playVoice(toVoiceRequest(rendering, sender), sender)
      .catch((e) => console.warn("[messenger] Abspielen fehlgeschlagen", e))
      .finally(() => {
        window.clearTimeout(t);
        setState("idle");
      });
  };

  const play = () => {
    unlockVoice(); // im Tipp, sonst blockt iOS
    if (state !== "idle") {
      stopVoice();
      setState("idle");
      return;
    }
    run();
  };

  // Neue Sprachnachricht spielt von selbst, wenn Ton schon einmal freigegeben wurde (Kopfhörer im Zug).
  useEffect(() => {
    const fresh = Date.now() - new Date(intent.createdAt).getTime() < 90_000;
    if (!fresh || !voiceUnlocked() || autoPlayed.has(intent.id)) return;
    autoPlayed.add(intent.id);
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intent.id, intent.createdAt]);

  return (
    <div className={cx(BUBBLE_IN, "w-[280px] max-w-full px-3 py-2")}>
      <span className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={play}
          aria-label={state === "idle" ? `Sprachnachricht von ${firstName(sender?.name)} abspielen` : "Anhalten"}
          className={cx("flex h-[38px] w-[38px] flex-none items-center justify-center rounded-full bg-accent text-on-accent", PRESS)}
        >
          <MIcon name={state === "idle" ? "play" : "pause"} size={16} />
        </button>
        <span aria-hidden="true" className="flex h-7 flex-1 items-center gap-[2px] overflow-hidden">
          {heights.map((h, i) => (
            <span
              key={i}
              className={cx("w-[3px] flex-none rounded-[2px]", state === "playing" ? "bg-accent motion-safe:animate-pulse" : "bg-muted")}
              style={{ height: h }}
            />
          ))}
        </span>
        <span className="text-[11px] text-muted">0:{String(seconds).padStart(2, "0")}</span>
      </span>
      {showText && <p lang={rendering.language} className="mt-2 text-[15px] leading-[21px]">{rendering.text}</p>}
      {(mine || (rendering.actions.length > 0 && onPick)) && (
        <span className="mt-2 block">
          {mine ? (
            <Answered text={replyText(mine, intent, viewerLanguage)} />
          ) : onPick ? (
            <Actions compact actions={rendering.actions} onPick={onPick} />
          ) : null}
        </span>
      )}
      {failed}
      <span className="mt-1 flex items-center justify-between gap-2 text-[11px] text-muted">
        <button type="button" onClick={() => setShowText((v) => !v)} className="underline-offset-2 hover:underline" aria-expanded={showText}>
          {showText ? "Text ausblenden" : "Als Text"}
        </button>
        <span>
          {hint ? `${hint} · ` : ""}
          {time(intent.createdAt)}
        </span>
      </span>
    </div>
  );
}

/* ---------- Eingehende Nachricht ---------- */

export function IncomingIntent({ intent, me, sender, api, showName }: {
  intent: Intent;
  me: Profile;
  sender?: Profile;
  api: MessengerApi;
  showName: boolean;
}) {
  const [showOriginal, setShowOriginal] = useState(false);
  const [error, setError] = useState(false);
  const { ensureRendering, renderingFor, replies, answer } = api;

  useEffect(() => {
    void ensureRendering(intent, me);
  }, [ensureRendering, intent, me]);

  const state = renderingFor(intent, me);
  const mine = replies.find((r) => r.intentId === intent.id && r.fromId === me.id);
  const pick = (a: RenderAction) => {
    setError(false);
    answer(intent, a).catch(() => setError(true));
  };

  // Geste (#158): 👍/👎 → passender Button der Karte, ✋ → „Später“ als Rückfrage (info). Wie ein Button-Klick.
  const gesture = async (input: InputResult): Promise<boolean> => {
    const en = /^en\b/i.test(me.language);
    const action: RenderAction | undefined =
      input.answer === "info"
        ? { id: "a-gesture-later", label: en ? "Later" : "Später", answer: "info" }
        : state?.status === "ready"
          ? state.rendering.actions.find((a) => a.answer === input.answer)
          : undefined;
    if (!action) return false;
    setError(false);
    try {
      await answer(intent, action);
      return true;
    } catch {
      setError(true);
      return false;
    }
  };

  const name = showName ? <span className="mb-1 ml-3 block text-[12px] font-semibold text-accent">{firstName(sender?.name)}</span> : null;

  if (!state || state.status === "loading") {
    return (
      <div className="self-start">
        {name}
        <Skeleton />
      </div>
    );
  }

  const rendering: Shown =
    state.status === "ready"
      ? { ...state.rendering, actions: localizeActions(state.rendering.actions, me.language) }
      : {
          intentId: intent.id,
          profileId: me.id,
          text: intent.summary || intent.original.text,
          language: intent.language,
          length: "long",
          medium: "text",
          adapterId: "output-chat",
          actions: [],
          tone: intent.emotion,
          isFallback: true,
        };
  const hint = hintFor(rendering, intent);
  const failed = error ? <span role="alert" className="mt-1 block text-[12px] text-urgent">Nicht gesendet. Nochmal tippen.</span> : null;

  if (rendering.adapterId === "output-voice") {
    return (
      <div className="max-w-[min(86%,560px)] self-start">
        {name}
        <VoiceBubble
          intent={intent}
          rendering={rendering}
          sender={sender}
          hint={hint}
          mine={mine}
          onPick={pick}
          failed={failed}
          viewerLanguage={me.language}
        />
      </div>
    );
  }

  if (rendering.adapterId === "output-visual") {
    const sub = [intent.context.slice(0, 2).map((c) => c.value).join(", "), deadlineText(intent.deadline)].filter(Boolean).join(" · ");
    return (
      <section aria-label={`Entscheidung von ${firstName(sender?.name)}`} className="w-[300px] max-w-[min(86%,560px)] self-start">
        {name}
        <div className={cx(BUBBLE_IN, "flex flex-col gap-2.5 p-3")}>
          <span className="flex flex-col gap-0.5">
            <span lang={rendering.language} className="text-[16px] font-semibold leading-[22px]">{rendering.text}</span>
            {sub && <span className="text-[13px] text-muted">{sub}</span>}
          </span>
          {mine ? (
            <Answered text={replyText(mine, intent, me.language)} />
          ) : rendering.actions.length ? (
            <Actions actions={rendering.actions} onPick={pick} />
          ) : null}
          {!mine && rendering.actions.some((a) => a.answer === "yes") && (
            <GestureReply language={me.language} onAnswer={gesture} showButtons={false} />
          )}
          {failed}
          <span className="-mt-1 flex items-center justify-end gap-1 text-[11px] text-muted">
            <button type="button" onClick={() => setShowOriginal((v) => !v)} aria-expanded={showOriginal} className="hover:underline">
              {hint ?? "Original"}
            </button>
            · {time(intent.createdAt)}
          </span>
          {showOriginal && <OriginalPanel intent={intent} />}
        </div>
      </section>
    );
  }

  const isLine = rendering.adapterId === "output-buttons";
  return (
    <div className="max-w-[min(86%,560px)] self-start">
      {name}
      <div
        role="button"
        tabIndex={0}
        aria-expanded={showOriginal}
        aria-label={hint ? `Nachricht von ${firstName(sender?.name)}, ${hint}. Antippen für das Original.` : undefined}
        onClick={() => setShowOriginal((v) => !v)}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setShowOriginal((v) => !v))}
        className={cx(BUBBLE_IN, "cursor-pointer px-3 py-2 text-left text-[16px] leading-[22px]")}
      >
        <span lang={rendering.language}>{rendering.text}</span>
        <Meta>
          {intent.original.medium === "speech" && <MIcon name="mic" size={12} />}
          {hint ? `${hint} · ` : ""}
          {time(intent.createdAt)}
        </Meta>
        {(rendering.actions.length > 0 || mine) && (
          <span className="mt-2 block clear-both pt-0.5">
            {mine ? (
              <Answered text={replyText(mine, intent, me.language)} />
            ) : (
              <Actions compact={isLine} actions={rendering.actions} onPick={pick} />
            )}
          </span>
        )}
        {failed}
        {showOriginal && <OriginalPanel intent={intent} />}
      </div>
      {/* Ja/Nein immer auch per Geste (#168), außerhalb der Bubble, weil ein Tipp darauf das Original aufklappt. */}
      {!mine && rendering.actions.some((a) => a.answer === "yes") && (
        <div className="mt-2">
          <GestureReply language={me.language} onAnswer={gesture} showButtons={false} />
        </div>
      )}
    </div>
  );
}

/* ---------- Ausgehende Nachricht ---------- */

const HOW: Record<string, string> = {
  "output-buttons": "als eine Zeile mit Antworten",
  "output-voice": "als Sprachnachricht",
  "output-visual": "als Entscheidungskarte",
  "output-chat": "als Nachricht",
};

function Delivery({ intent, profile, api }: { intent: Intent; profile: Profile; api: MessengerApi }) {
  const { ensureRendering, renderingFor, replies } = api;
  useEffect(() => {
    void ensureRendering(intent, profile);
  }, [ensureRendering, intent, profile]);
  const state = renderingFor(intent, profile);
  const reply = replies.find((r) => r.intentId === intent.id && r.fromId === profile.id);
  const r = state?.status === "ready" ? state.rendering : null;
  const lang = r && base(r.language) !== base(intent.original.language ?? intent.language) ? ` auf ${langName(r.language)}` : "";
  return (
    <li className="flex gap-2.5 py-2">
      <Avatar name={profile.name} size={30} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex items-baseline gap-2">
          <span className="flex-1 truncate text-[14px] font-semibold">{firstName(profile.name)}</span>
          <span className={cx("text-[12px]", reply ? "font-semibold text-accent" : "text-muted")}>
            {reply ? replyText(reply, intent, api.me?.language) : "offen"}
          </span>
        </span>
        {!state || state.status === "loading" ? (
          <span className="h-3 w-[70%] animate-pulse rounded-full bg-surface-2 motion-reduce:animate-none" />
        ) : r ? (
          <>
            <span className="text-[12px] text-muted">
              {HOW[r.adapterId] ?? "als Nachricht"}
              {lang}
            </span>
            <span lang={r.language} className="line-clamp-2 text-[13px] leading-[18px]">{r.text}</span>
          </>
        ) : (
          <span className="text-[12px] text-muted">Darstellung gerade nicht abrufbar</span>
        )}
      </span>
    </li>
  );
}

export function OutgoingIntent({ intent, api }: { intent: Intent; api: MessengerApi }) {
  const [open, setOpen] = useState(false);
  const recipients = intent.recipientIds.map((id) => api.people.get(id)).filter((p): p is Profile => !!p);
  const answered = recipients.filter((p) => api.replies.some((r) => r.intentId === intent.id && r.fromId === p.id && !r.id.startsWith("tmp-")));
  const all = recipients.length > 0 && answered.length === recipients.length;
  return (
    <div className="flex max-w-[min(86%,560px)] flex-col items-end self-end">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={`Deine Nachricht. ${open ? "Info schließen" : "Antippen für Nachricht-Info"}.`}
        className={cx(BUBBLE_OUT, "px-3 py-2 text-left text-[16px] leading-[22px]", PRESS)}
      >
        <span>{intent.original.text}</span>
        <Meta onAccent>
          {intent.original.medium === "speech" && <MIcon name="mic" size={12} />}
          {time(intent.createdAt)}
          <MIcon name={all ? "checks" : "check"} size={14} />
        </Meta>
      </button>
      {open && (
        <section aria-label="Nachricht-Info" className="mt-1.5 w-[300px] max-w-full rounded-[16px] border border-line bg-surface px-3 py-2 shadow-card">
          <span className="block pt-1 text-[12px] font-semibold uppercase tracking-[.04em] text-muted">So kam es an</span>
          <ul className="divide-y divide-line">
            {recipients.map((p) => (
              <Delivery key={p.id} intent={intent} profile={p} api={api} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export function PendingBubble({ p, onRetry }: { p: Pending; onRetry: () => void }) {
  const failed = p.status === "failed";
  return (
    <div className="flex max-w-[min(86%,560px)] flex-col items-end self-end">
      <div className={cx(BUBBLE_OUT, "px-3 py-2 text-[16px] leading-[22px]", !failed && "opacity-75")}>
        <span>{p.original.text}</span>
        <Meta onAccent>{failed ? "nicht gesendet" : "wird gesendet"}</Meta>
      </div>
      {failed && (
        <button type="button" onClick={onRetry} className="mt-1 flex items-center gap-1 text-[12px] font-medium text-urgent hover:underline">
          <MIcon name="alert" size={14} /> Nochmal senden
        </button>
      )}
    </div>
  );
}

export function ReplyBubble({
  reply,
  intent,
  mine,
  name,
  showName,
  viewerLanguage,
}: {
  reply: ReplyIntent;
  intent?: Intent;
  mine: boolean;
  name?: string;
  showName: boolean;
  viewerLanguage?: string;
}) {
  const quote = intent?.topic || intent?.summary;
  return (
    <div className={cx("flex max-w-[80%] flex-col", mine ? "items-end self-end" : "items-start self-start")}>
      {showName && !mine && <span className="mb-1 ml-3 block text-[12px] font-semibold text-accent">{firstName(name)}</span>}
      <div className={cx(mine ? BUBBLE_OUT : BUBBLE_IN, "px-3 py-2 text-[16px] leading-[22px]")}>
        {quote && (
          <span className={cx("mb-1 block border-l-2 pl-2 text-[12px] leading-4", mine ? "border-on-accent/50 opacity-85" : "border-accent text-muted")}>
            {quote}
          </span>
        )}
        <span>{replyText(reply, intent, viewerLanguage)}</span>
        <Meta onAccent={mine}>{reply.id.startsWith("tmp-") ? "wird gesendet" : time(reply.createdAt)}</Meta>
      </div>
    </div>
  );
}
