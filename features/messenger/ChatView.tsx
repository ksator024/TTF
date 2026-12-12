"use client";
// messenger · Chat (1:1 und Gruppe): Kopf, Verlauf, Eingabe mit Text oder Sprachnachricht.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Intent, Original, Profile, ReplyIntent, Situation } from "@/core/contract";
import { updateProfile } from "@/core/data";
import { cx } from "@/design/ui";
import { inputSpeech, speechErrorMessage } from "@/features/input-speech/input";
import { Avatar, IncomingIntent, OutgoingIntent, PendingBubble, ReplyBubble } from "./Bubbles";
import { MIcon, type MIconName } from "./icons";
import { convKey, firstName, intentKey, SITUATION_TEXT, type Conversation } from "./model";
import { SEED_GROUPS } from "./seed";
import type { MessengerApi, Pending } from "./useMessenger";

const ROUND = "flex h-11 w-11 flex-none items-center justify-center rounded-full transition-[background-color,transform] duration-[var(--dur-fast)] ease-[var(--ease)] active:scale-[.97]";

const SIT_ICON: Record<Situation, MIconName> = { default: "desk", meeting: "meeting", driving: "move", busy: "busy" };

/** Wer ist gerade wo – live, damit sichtbar ist, warum jede Nachricht anders ankommt. */
function NowStrip({ me, others }: { me: Profile; others: Profile[] }) {
  const all = [me, ...others];
  return (
    <div role="list" aria-label="Gerade" className="flex gap-2 overflow-x-auto border-b border-line bg-bg px-3.5 py-2 [scrollbar-width:none]">
      {all.map((p) => {
        const mine = p.id === me.id;
        return (
          <span
            role="listitem"
            key={`${p.id}-${p.situation}`}
            className={cx(
              "inline-flex h-8 flex-none items-center gap-1.5 rounded-full pl-1.5 pr-3 text-[13px]",
              mine ? "bg-brand-green text-white" : "bg-accent-soft text-accent",
            )}
          >
            <span className={cx("flex h-6 w-6 items-center justify-center rounded-full", mine ? "bg-white/15 text-brand-dot" : "bg-surface text-accent")}>
              <MIcon name={SIT_ICON[p.situation]} size={14} />
            </span>
            <span className="font-semibold">{mine ? "You" : firstName(p.name)}</span>
            <span className={mine ? "text-white/80" : "opacity-80"}>{SITUATION_TEXT[p.situation].label}</span>
          </span>
        );
      })}
    </div>
  );
}

const LANGS = [
  { id: "de", label: "DE", name: "Deutsch" },
  { id: "en", label: "EN", name: "English" },
] as const;

/** Empfangssprache direkt im Chat umschalten (praktisch für Demos). Ändert profile.language, Nachrichten werden neu dargestellt. */
function LangToggle({ me, api }: { me: Profile; api: MessengerApi }) {
  const [error, setError] = useState(false);
  const current = me.language.toLowerCase().startsWith("en") ? "en" : "de";
  const save = (p: Profile) => api.setProfiles((xs) => xs.map((x) => (x.id === p.id ? p : x)));
  const pick = async (language: string) => {
    if (language === current) return;
    setError(false);
    save({ ...me, language }); // optimistisch
    try {
      save(await updateProfile(me.id, { language }));
    } catch {
      save(me);
      setError(true);
    }
  };
  return (
    <div role="radiogroup" aria-label="Language" title={error ? "Not saved. Tap again." : "Receive messages in"} className={cx("mr-1 flex flex-none rounded-full border bg-surface p-0.5", error ? "border-urgent" : "border-line")}>
      {LANGS.map((l) => (
        <button
          key={l.id}
          type="button"
          role="radio"
          aria-checked={current === l.id}
          title={l.name}
          onClick={() => void pick(l.id)}
          className={cx(
            "flex h-9 min-w-10 items-center justify-center rounded-full px-2.5 text-[13px] font-semibold transition-colors duration-[var(--dur-fast)] ease-[var(--ease)]",
            current === l.id ? "bg-accent text-on-accent" : "text-ink hover:bg-surface-2",
          )}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}

type Item =
  | { type: "intent"; at: string; intent: Intent }
  | { type: "reply"; at: string; reply: ReplyIntent; intent?: Intent }
  | { type: "pending"; at: string; pending: Pending };

function dayLabel(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return "Today";
  const y = new Date(now);
  y.setDate(now.getDate() - 1);
  if (d.toDateString() === y.toDateString()) return "Yesterday";
  return d.toLocaleDateString("de-AT", { weekday: "long", day: "numeric", month: "long" });
}

function Composer({ me, conv, api }: { me: Profile; conv: Conversation; api: MessengerApi }) {
  const [text, setText] = useState("");
  const [rec, setRec] = useState<"idle" | "recording" | "working">("idle");
  const [seconds, setSeconds] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const others = conv.members.filter((m) => m !== me.id);
  const placeholder = conv.isGroup ? `Message to ${conv.name}` : `Message to ${firstName(api.people.get(others[0] ?? "")?.name)}`;

  useEffect(() => {
    if (rec !== "recording") return;
    const t = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [rec]);

  const submit = (original: Original) => void api.send(conv.members, original);

  const sendText = () => {
    const t = text.trim();
    if (!t) return;
    setText("");
    setNotice(null);
    submit({ text: t, medium: "text", language: me.language });
  };

  const startRec = () => {
    setNotice(null);
    setSeconds(0);
    setRec("recording");
    inputSpeech
      .capture()
      .then((result) => {
        setRec("idle");
        if (result.original.text.trim()) submit({ ...result.original, medium: "speech" });
      })
      .catch((err) => {
        setRec("idle");
        const msg = speechErrorMessage(err);
        if (msg) setNotice(msg);
      });
  };

  const stopRec = () => {
    setRec("working");
    inputSpeech.stop();
  };

  if (rec !== "idle") {
    return (
      <footer className="flex items-center gap-2 bg-bg px-2.5 pb-[max(env(safe-area-inset-bottom),12px)] pt-2">
        <span className="flex h-11 flex-1 items-center gap-3 rounded-full border border-line bg-surface px-4">
          <span className={cx("h-2.5 w-2.5 rounded-full bg-urgent", rec === "recording" && "motion-safe:animate-pulse")} aria-hidden="true" />
          <span className="text-[15px] tabular-nums">
            {rec === "recording" ? `0:${String(seconds).padStart(2, "0")}` : "Processing …"}
          </span>
        </span>
        <button
          type="button"
          onClick={stopRec}
          disabled={rec !== "recording"}
          aria-label="Stop recording and send"
          className={cx(ROUND, "bg-accent text-on-accent disabled:opacity-60")}
        >
          <MIcon name="send" size={20} />
        </button>
      </footer>
    );
  }

  return (
    <footer className="flex flex-col bg-bg px-2.5 pb-[max(env(safe-area-inset-bottom),12px)] pt-2">
      {notice && (
        <p role="status" className="mb-1.5 px-3 text-[13px] text-urgent">
          {notice}
        </p>
      )}
      <form
        className="flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          sendText();
        }}
      >
        <label className="flex h-11 min-w-0 flex-1 items-center rounded-full border border-line bg-surface px-4 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus">
          <span className="sr-only">{placeholder}</span>
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Message"
            maxLength={4000}
            enterKeyHint="send"
            className="min-w-0 flex-1 border-0 bg-transparent text-[16px] outline-none placeholder:text-muted"
          />
        </label>
        {text.trim() ? (
          <button type="submit" aria-label="Send" className={cx(ROUND, "bg-accent text-on-accent")}>
            <MIcon name="send" size={20} />
          </button>
        ) : (
          <button type="button" onClick={startRec} aria-label="Record voice message" className={cx(ROUND, "bg-accent text-on-accent")}>
            <MIcon name="mic" size={20} />
          </button>
        )}
      </form>
    </footer>
  );
}

export function ChatView({ me, conv, api, onBack }: { me: Profile; conv: Conversation; api: MessengerApi; onBack: () => void }) {
  const scroller = useRef<HTMLDivElement>(null);
  const others = conv.members.filter((m) => m !== me.id).map((id) => api.people.get(id)).filter((p): p is Profile => !!p);
  const single = !conv.isGroup ? others[0] : undefined;
  const subtitle = single
    ? SITUATION_TEXT[single.situation].label
    : others.map((p) => firstName(p.name)).join(", ");
  const isDemo = SEED_GROUPS.some((g) => g.name === conv.name) || conv.members.every((m) => m.startsWith("m-"));

  const items = useMemo<Item[]>(() => {
    const inConv = api.intents.filter((i) => intentKey(i) === conv.key);
    const ids = new Map(inConv.map((i) => [i.id, i]));
    const list: Item[] = [
      ...inConv.map((intent) => ({ type: "intent" as const, at: intent.createdAt, intent })),
      ...api.replies.filter((r) => ids.has(r.intentId)).map((reply) => ({ type: "reply" as const, at: reply.createdAt, reply, intent: ids.get(reply.intentId) })),
      ...api.pending.filter((p) => convKey(p.members) === conv.key).map((pending) => ({ type: "pending" as const, at: pending.createdAt, pending })),
    ];
    return list.sort((a, b) => a.at.localeCompare(b.at));
  }, [api.intents, api.replies, api.pending, conv.key]);

  useLayoutEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [items.length, conv.key]);

  let lastDay = "";
  return (
    <section aria-label={`Chat ${conv.name}`} className="flex h-full min-h-0 flex-1 flex-col bg-bg">
      <header className="flex items-center gap-1.5 border-b border-line bg-bg px-2 pb-2 pt-[max(env(safe-area-inset-top),10px)]">
        <button type="button" onClick={onBack} aria-label="Back to chats" className={cx(ROUND, "hover:bg-surface-2 md:hidden")}>
          <MIcon name="back" />
        </button>
        <span className="ml-1 md:ml-3">
          <Avatar name={conv.name} group={conv.isGroup} size={38} />
        </span>
        <span className="ml-1 flex min-w-0 flex-1 flex-col">
          <span className="flex items-center gap-2 truncate text-[16px] font-semibold">
            {conv.name}
            {isDemo && <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-medium text-muted">Demo</span>}
          </span>
          <span className="truncate text-[13px] text-muted">{subtitle}</span>
        </span>
        <LangToggle me={me} api={api} />
      </header>
      <NowStrip me={me} others={others} />

      <div ref={scroller} className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto px-3.5 py-3" aria-live="polite">
        {items.length === 0 && (
          <div className="m-auto flex max-w-[260px] flex-col items-center gap-2 text-center">
            <Avatar name={conv.name} group={conv.isGroup} size={64} tone="accent" />
            <p className="text-[15px] font-semibold">{conv.name}</p>
            <p className="text-[13px] text-muted">Just type or talk.</p>
          </div>
        )}
        {items.map((it, idx) => {
          const day = dayLabel(it.at);
          const sep = day !== lastDay;
          lastDay = day;
          const prev = items[idx - 1];
          const author = it.type === "intent" ? it.intent.senderId : it.type === "reply" ? it.reply.fromId : me.id;
          const prevAuthor = prev ? (prev.type === "intent" ? prev.intent.senderId : prev.type === "reply" ? prev.reply.fromId : me.id) : null;
          const showName = conv.isGroup && author !== me.id && (sep || author !== prevAuthor);
          const gap = prev && author !== prevAuthor ? "mt-2" : "";
          return (
            <div key={it.type === "intent" ? it.intent.id : it.type === "reply" ? it.reply.id : it.pending.tempId} className={cx("flex flex-col", gap)}>
              {sep && (
                <span className="mb-2 self-center rounded-full bg-surface-2 px-2.5 py-1 text-[11px] font-semibold text-muted">{day}</span>
              )}
              {it.type === "intent" ? (
                it.intent.senderId === me.id ? (
                  <OutgoingIntent intent={it.intent} api={api} />
                ) : (
                  <IncomingIntent intent={it.intent} me={me} sender={api.people.get(it.intent.senderId)} api={api} showName={showName} />
                )
              ) : it.type === "reply" ? (
                <ReplyBubble
                  reply={it.reply}
                  intent={it.intent}
                  mine={it.reply.fromId === me.id}
                  name={api.people.get(it.reply.fromId)?.name}
                  showName={showName}
                  viewerLanguage={me.language}
                />
              ) : (
                <PendingBubble p={it.pending} onRetry={() => void api.send(it.pending.members, it.pending.original, it.pending.tempId)} />
              )}
            </div>
          );
        })}
      </div>

      <Composer me={me} conv={conv} api={api} />
    </section>
  );
}
