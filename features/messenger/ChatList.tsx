"use client";
// messenger · Chatliste: Situation oben, Filter Alle/Offen, Zeilen mit Vorschau und Schnellantwort-Hinweis.
import { useEffect, useState } from "react";
import type { Intent, Need, Profile, Situation } from "@/core/contract";
import { updateProfile } from "@/core/data";
import { cx } from "@/design/ui";
import { changeSituation } from "@/features/situation/seed";
import { Avatar } from "./Bubbles";
import { MIcon, type MIconName } from "./icons";
import { ModeLine } from "./ModeBanner";
import { firstName, intentKey, modeInfo, replyText, SITUATION_TEXT, time, type Conversation } from "./model";
import { isListed } from "./seed";
import type { MessengerApi } from "./useMessenger";
import { useSendMedium, type SendMedium } from "./sendMedium";

const ROUND = "flex h-11 w-11 flex-none items-center justify-center rounded-full transition-[background-color,transform] duration-[var(--dur-fast)] ease-[var(--ease)] active:scale-[.97]";
const SIT_ICON: Record<Situation, MIconName> = { default: "desk", meeting: "meeting", driving: "move", busy: "busy" };
const SITUATIONS: Situation[] = ["default", "meeting", "driving", "busy"];

/** Wartet diese Unterhaltung auf meine Antwort? */
export function openFor(conv: Conversation, me: string, api: MessengerApi): Intent[] {
  return api.intents.filter(
    (i) =>
      i.senderId !== me &&
      i.recipientIds.includes(me) &&
      i.kind !== "info" &&
      intentKey(i) === conv.key &&
      !api.replies.some((r) => r.intentId === i.id && r.fromId === me),
  );
}

function Preview({ conv, me, api }: { conv: Conversation; me: Profile; api: MessengerApi }) {
  const last = conv.last;
  const lastReply = api.replies.filter((r) => last && r.intentId === last.id).at(-1);
  if (lastReply && conv.lastAt === lastReply.createdAt) {
    const who = lastReply.fromId === me.id ? "Du" : firstName(api.people.get(lastReply.fromId)?.name);
    return <>{`${who}: ${replyText(lastReply, last, me.language)}`}</>;
  }
  if (!last) return <span className="text-muted">Noch keine Nachrichten</span>;
  if (last.senderId === me.id) return <>{`Du: ${last.original.text}`}</>;
  const r = api.renderingFor(last, me);
  const text = r?.status === "ready" ? r.rendering.text : last.summary || last.original.text;
  const who = conv.isGroup ? `${firstName(api.people.get(last.senderId)?.name)}: ` : "";
  return (
    <>
      {last.original.medium === "speech" && <MIcon name="mic" size={14} className="mr-1 inline align-[-2px] text-muted" />}
      {who + text}
    </>
  );
}

const MEDIA: { need: Need; label: string }[] = [
  { need: "text", label: "Text" },
  { need: "audio", label: "Sprache" },
  { need: "visual", label: "Karte" },
];

const SEND: { id: SendMedium; label: string }[] = [
  { id: "text", label: "Tippen" },
  { id: "speech", label: "Sprache" },
];

/** Umschalter mit Beschriftung links, z. B. „Empfangen: Text | Sprache | Karte“. */
export function Segmented<T extends string>({ label, options, value, onPick }: { label: string; options: { id: T; label: string }[]; value: T; onPick: (v: T) => void }) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-[76px] flex-none text-[13px] text-muted">{label}</span>
      <div role="radiogroup" aria-label={label} className="flex flex-1 rounded-full border border-line bg-surface p-1">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={value === o.id}
            onClick={() => onPick(o.id)}
            className={cx(
              "flex h-9 flex-1 items-center justify-center rounded-full text-[14px] font-semibold transition-colors duration-[var(--dur-fast)] ease-[var(--ease)]",
              value === o.id ? "bg-accent text-on-accent" : "text-ink hover:bg-surface-2",
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** In „Normal“: wie neue Nachrichten ankommen und wie ich antworte. Setzt needs[0], die übrigen bleiben dahinter. */
function MediaPicker({ me, api }: { me: Profile; api: MessengerApi }) {
  const [error, setError] = useState(false);
  const current = me.needs[0];
  const save = (p: Profile) => api.setProfiles((xs) => xs.map((x) => (x.id === p.id ? p : x)));
  const pick = async (need: Need) => {
    if (need === current) return;
    const needs: Need[] = [need, ...me.needs.filter((n) => n !== need)];
    setError(false);
    save({ ...me, needs }); // optimistisch
    try {
      save(await updateProfile(me.id, { needs }));
    } catch {
      save(me);
      setError(true);
    }
  };
  const [send, setSend] = useSendMedium(me.id);
  return (
    <div className="mt-3 flex flex-col gap-1.5">
      <Segmented label="Empfangen" options={MEDIA.map((m) => ({ id: m.need, label: m.label }))} value={current} onPick={(n) => void pick(n)} />
      <Segmented label="Senden" options={SEND} value={send} onPick={setSend} />
      {error && (
        <p role="alert" className="text-[13px] text-urgent">
          Nicht gespeichert. Nochmal tippen.
        </p>
      )}
    </div>
  );
}

export function SituationSheet({ me, onClose, onSaved }: { me: Profile; onClose: () => void; onSaved: (p: Profile) => void }) {
  const [busy, setBusy] = useState<Situation | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const pick = async (s: Situation) => {
    setBusy(s);
    setError(false);
    onSaved({ ...me, situation: s }); // optimistisch
    try {
      onSaved(await changeSituation(me, s));
      onClose();
    } catch {
      onSaved(me);
      setError(true);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center md:items-center" role="presentation">
      <button type="button" aria-label="Schließen" onClick={onClose} className="absolute inset-0 bg-[rgb(27_36_32/.32)] dark:bg-[rgb(0_0_0/.55)]" />
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Wo bist du gerade?"
        className="relative w-full max-w-[440px] rounded-t-[28px] bg-bg px-4 pb-[max(env(safe-area-inset-bottom),20px)] pt-3 shadow-card md:rounded-[24px] md:pb-5"
      >
        <div className="mx-auto mb-3 h-1 w-9 rounded-full bg-line md:hidden" aria-hidden="true" />
        <h2 className="px-1 pb-3 text-[17px] font-semibold">Wo bist du gerade?</h2>
        <ul className="overflow-hidden rounded-[18px] border border-line bg-surface">
          {SITUATIONS.map((s) => (
            <li key={s} className="border-b border-line last:border-b-0">
              <button
                type="button"
                onClick={() => void pick(s)}
                aria-pressed={me.situation === s}
                className="flex w-full items-center gap-3 px-3.5 py-3 text-left hover:bg-surface-2"
              >
                <span className="flex h-[38px] w-[38px] flex-none items-center justify-center rounded-full bg-accent-soft text-accent">
                  <MIcon name={SIT_ICON[s]} />
                </span>
                <span className="flex flex-1 flex-col">
                  <span className="text-[15px] font-semibold">{SITUATION_TEXT[s].label}</span>
                  <span className="text-[13px] text-muted">
                    Ausgabe: {modeInfo(s, me.needs).output} · Antwort: {modeInfo(s, me.needs).input}
                  </span>
                </span>
                {me.situation === s && <MIcon name="check" className="text-accent" />}
                {busy === s && <span className="sr-only">Wird gespeichert</span>}
              </button>
            </li>
          ))}
        </ul>
        {error && (
          <p role="alert" className="mt-2 px-1 text-[13px] text-urgent">
            Nicht gespeichert. Nochmal versuchen.
          </p>
        )}
      </section>
    </div>
  );
}

export function NewChatSheet({ me, api, onClose, onOpen }: { me: Profile; api: MessengerApi; onClose: () => void; onOpen: (members: string[]) => void }) {
  const [picked, setPicked] = useState<string[]>([]);
  const people = api.profiles.filter((p) => p.id !== me.id && isListed(p.id)).sort((a, b) => a.name.localeCompare(b.name));
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const toggle = (id: string) => setPicked((xs) => (xs.includes(id) ? xs.filter((x) => x !== id) : [...xs, id]));
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center md:items-center" role="presentation">
      <button type="button" aria-label="Schließen" onClick={onClose} className="absolute inset-0 bg-[rgb(27_36_32/.32)] dark:bg-[rgb(0_0_0/.55)]" />
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Neuer Chat"
        className="relative flex max-h-[85dvh] w-full max-w-[440px] flex-col rounded-t-[28px] bg-bg pb-[max(env(safe-area-inset-bottom),16px)] shadow-card md:rounded-[24px]"
      >
        <div className="flex items-center px-2 pt-3">
          <button type="button" onClick={onClose} className="h-11 px-3 text-[15px] font-medium text-muted">
            Abbrechen
          </button>
          <h2 className="flex-1 text-center text-[17px] font-semibold">Neuer Chat</h2>
          <button
            type="button"
            disabled={!picked.length}
            onClick={() => onOpen([me.id, ...picked])}
            className="h-11 px-3 text-[15px] font-semibold text-accent disabled:opacity-40"
          >
            Starten
          </button>
        </div>
        <ul className="mt-2 overflow-y-auto px-2">
          {people.map((p) => {
            const on = picked.includes(p.id);
            return (
              <li key={p.id}>
                <button type="button" aria-pressed={on} onClick={() => toggle(p.id)} className="flex w-full items-center gap-3 rounded-[14px] px-2 py-2 text-left hover:bg-surface-2">
                  <Avatar name={p.name} size={42} />
                  <span className="flex flex-1 flex-col">
                    <span className="text-[16px] font-semibold">{p.name}</span>
                    <span className="text-[13px] text-muted">{SITUATION_TEXT[p.situation].label}</span>
                  </span>
                  <span
                    aria-hidden="true"
                    className={cx("flex h-6 w-6 items-center justify-center rounded-full border", on ? "border-accent bg-accent text-on-accent" : "border-line")}
                  >
                    {on && <MIcon name="check" size={14} />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

export function ChatList({
  me,
  convs,
  activeKey,
  api,
  onOpen,
  onNew,
  onSituation,
  onSwitch,
}: {
  me: Profile;
  convs: Conversation[];
  activeKey: string | null;
  api: MessengerApi;
  onOpen: (key: string) => void;
  onNew: () => void;
  onSituation: () => void;
  onSwitch: () => void;
}) {
  const [filter, setFilter] = useState<"all" | "open">("all");
  const withOpen = convs.map((c) => ({ c, open: openFor(c, me.id, api) }));
  const openCount = withOpen.filter((x) => x.open.length).length;
  const shown = filter === "open" ? withOpen.filter((x) => x.open.length) : withOpen;
  const sit = SITUATION_TEXT[me.situation];
  const [send] = useSendMedium(me.id);
  const mode = modeInfo(me.situation, me.needs, send);

  // Vorschau in der eigenen Darstellung: letzte eingehende Nachricht je Chat vorbereiten.
  useEffect(() => {
    for (const c of convs) if (c.last && c.last.senderId !== me.id) void api.ensureRendering(c.last, me);
  }, [convs, me, api]);

  return (
    <section aria-label="Chats" className="flex h-full min-h-0 flex-col bg-bg">
      <header className="flex flex-col px-5 pt-[max(env(safe-area-inset-top),14px)]">
        <div className="flex h-11 items-center justify-between">
          <button type="button" onClick={onSwitch} aria-label={`Angemeldet als ${me.name}. Profil wechseln`} className="rounded-full">
            <Avatar name={me.name} size={36} tone="accent" />
          </button>
          <button type="button" onClick={onNew} aria-label="Neuer Chat" className={cx(ROUND, "bg-accent text-on-accent")}>
            <MIcon name="plus" />
          </button>
        </div>
        <h1 className="mb-3.5 mt-1.5 text-[34px] font-bold leading-10 tracking-[-.02em]">Chats</h1>
        <button
          type="button"
          onClick={onSituation}
          aria-label={`Gerade: ${sit.label}. ${sit.hint}. Ändern`}
          className="group relative flex items-center gap-3.5 overflow-hidden rounded-[20px] bg-brand-green px-4 py-3.5 text-left text-white shadow-card transition-transform duration-[var(--dur-fast)] ease-[var(--ease)] active:scale-[.99]"
        >
          <span className="relative flex h-11 w-11 flex-none items-center justify-center rounded-full bg-white/12 text-brand-dot">
            <MIcon name={SIT_ICON[me.situation]} size={22} />
            <span aria-hidden="true" className="absolute -right-0.5 -top-0.5 flex h-3 w-3">
              <span className="absolute inline-flex h-full w-full rounded-full bg-brand-dot opacity-70 motion-safe:animate-ping" />
              <span className="relative inline-flex h-3 w-3 rounded-full border-2 border-brand-green bg-brand-dot" />
            </span>
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-[11px] font-semibold uppercase tracking-[.08em] text-brand-dot">Gerade</span>
            <span className="text-[20px] font-semibold leading-6 tracking-[-.01em]">{sit.label}</span>
            <span className="mt-1 text-[13px] leading-[18px] text-white/80">
              <span className="text-brand-dot">Erkannt:</span> {mode.source}
            </span>
            <ModeLine info={mode} className="text-[13px] leading-[18px]" />
          </span>
          <MIcon name="chevron" className="text-white/70" />
        </button>
        {me.situation === "default" && <MediaPicker me={me} api={api} />}
        <div className="-mx-5 mb-1.5 mt-3.5 flex gap-2 px-5" role="group" aria-label="Filter">
          {([
            ["all", "Alle", null],
            ["open", "Offen", openCount],
          ] as const).map(([id, label, n]) => (
            <button
              key={id}
              type="button"
              aria-pressed={filter === id}
              onClick={() => setFilter(id)}
              className={cx(
                "h-[34px] flex-none rounded-full border px-3.5 text-[13px]",
                filter === id ? "border-transparent bg-accent-soft font-semibold text-accent" : "border-line font-medium",
              )}
            >
              {label}
              {n ? <span className="ml-1 opacity-75">{n}</span> : null}
            </button>
          ))}
        </div>
      </header>

      <nav aria-label="Unterhaltungen" className="min-h-0 flex-1 overflow-y-auto">
        {api.loaded && shown.length === 0 && (
          <p className="px-5 py-10 text-center text-[15px] text-muted">
            {filter === "open" ? "Nichts offen. Alles beantwortet." : "Noch keine Chats."}
          </p>
        )}
        {!api.loaded &&
          [0, 1, 2].map((i) => (
            <div key={i} className="flex h-[74px] items-center gap-3 px-5" aria-hidden="true">
              <span className="h-[50px] w-[50px] animate-pulse rounded-full bg-surface-2 motion-reduce:animate-none" />
              <span className="flex flex-1 flex-col gap-2">
                <span className="h-3 w-1/2 animate-pulse rounded-full bg-surface-2 motion-reduce:animate-none" />
                <span className="h-3 w-3/4 animate-pulse rounded-full bg-surface-2 motion-reduce:animate-none" />
              </span>
            </div>
          ))}
        {shown.map(({ c, open }) => (
          <button
            key={c.key}
            type="button"
            onClick={() => onOpen(c.key)}
            aria-current={activeKey === c.key ? "true" : undefined}
            className={cx("flex h-[74px] w-full items-center gap-3 px-5 text-left transition-colors duration-[var(--dur-fast)] hover:bg-surface-2", activeKey === c.key && "bg-surface-2")}
          >
            <Avatar name={c.name} group={c.isGroup} />
            <span className="flex h-[74px] min-w-0 flex-1 flex-col justify-center gap-[3px] border-b border-line">
              <span className="flex items-baseline gap-2">
                <span className="flex-1 truncate text-[16px] font-semibold">{c.name}</span>
                {c.lastAt && <span className={cx("text-[13px]", open.length ? "font-semibold text-accent" : "text-muted")}>{time(c.lastAt)}</span>}
              </span>
              <span className="flex min-h-6 items-center gap-1.5">
                <span className={cx("min-w-0 flex-1 truncate text-[15px]", open.length ? "font-medium text-ink" : "text-muted")}>
                  <Preview conv={c} me={me} api={api} />
                </span>
                {open.length > 0 && (
                  <span className="inline-flex h-[26px] flex-none items-center rounded-full bg-accent-soft px-2.5 text-[12px] font-semibold text-accent">
                    {open.length === 1 ? "Antworten" : `${open.length} offen`}
                  </span>
                )}
              </span>
            </span>
          </button>
        ))}
      </nav>
    </section>
  );
}
