"use client";
// demo-stage · Kachel pro Teilnehmer: Profil, Situation, wie die Absicht bei ihm ankommt, seine Antwort.
import { useEffect, useState } from "react";
import type { Intent, Profile, ReplyIntent } from "@/core/contract";
import { Chip, Icon, MediumBadge, Skeleton, cx } from "@/design/ui";
import { MIcon } from "@/features/messenger/icons";
import { Icon as ContextIcon, iconFor } from "@/features/output-visual/icons";
import { SpeakerIcon } from "@/features/output-voice/SpeakerIcon";
import { situationLabel } from "@/features/situation/labels";
import { renderFor, renderKey, type StageRendering } from "./render";
import { replyLabel } from "./replies";

const NEED: Record<string, string> = { text: "Text", audio: "Hören", visual: "Visuell" };

type Props = {
  profile: Profile;
  intent: Intent | null;
  sender?: Profile;
  reply?: ReplyIntent;
  fresh: boolean;
  voiceOn: boolean;
  onSpeak: (key: string, r: StageRendering, intent: Intent, manual?: boolean) => void;
};

export function ParticipantTile({ profile, intent, sender, reply, fresh, voiceOn, onSpeak }: Props) {
  const role = !intent
    ? "idle"
    : intent.senderId === profile.id
      ? "sender"
      : intent.recipientIds.includes(profile.id)
        ? "recipient"
        : "other";

  const key = intent && role === "recipient" ? renderKey(intent, profile) : null;
  const [rendering, setRendering] = useState<{ key: string; r: StageRendering } | null>(null);

  useEffect(() => {
    if (!intent || !key) return;
    let alive = true;
    void renderFor(intent, profile).then((r) => alive && setRendering({ key, r }));
    return () => {
      alive = false;
    };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  const r = rendering && rendering.key === key ? rendering.r : null;

  // Ton auf Stage: Sprachausgaben automatisch am Beamer abspielen.
  useEffect(() => {
    if (r && key && intent && voiceOn && r.medium === "speech") onSpeak(key, r, intent);
  }, [r, key, voiceOn]); // eslint-disable-line react-hooks/exhaustive-deps

  const sit = situationLabel(profile.situation);

  return (
    <li
      className={cx(
        "flex min-w-0 flex-col gap-4 rounded-xl border bg-surface p-5 shadow-card transition-[border-color,box-shadow,opacity] duration-[var(--dur-slow)]",
        fresh && role !== "other" ? "border-accent shadow-[0_0_0_3px_var(--accent-soft)]" : "border-line",
        role === "other" && "opacity-55",
      )}
      data-role={role}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar profile={profile} />
          <div className="min-w-0">
            <p className="truncate text-xl font-semibold leading-tight">{profile.name}</p>
            <p className="truncate text-[13px] text-muted">
              {profile.language.toUpperCase()} · {profile.needs.map((n) => NEED[n] ?? n).join(", ")}
            </p>
          </div>
        </div>
        <Chip title="Situation">
          <MIcon name={sit.icon} size={16} className="mr-1 inline-block align-text-bottom" />
          {sit.label}
        </Chip>
      </header>

      <div className="flex min-h-[7.5rem] flex-1 flex-col gap-3">
        {role === "idle" && <p className="text-muted">Wartet auf eine Nachricht …</p>}
        {role === "other" && <p className="text-muted">Nicht beteiligt</p>}
        {role === "sender" && intent && <SenderBody intent={intent} />}
        {role === "recipient" && intent && (
          <RecipientBody
            intent={intent}
            profile={profile}
            rendering={r}
            voiceOn={voiceOn}
            onReplay={() => r && key && onSpeak(key, r, intent, true)}
          />
        )}
      </div>

      {role === "recipient" && intent && <ReplyLine intent={intent} reply={reply} senderName={sender?.name} />}
    </li>
  );
}

function Avatar({ profile }: { profile: Profile }) {
  const initial = profile.name.trim().charAt(0).toUpperCase() || "?";
  return (
    <span
      aria-hidden
      className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent-soft text-lg font-semibold text-accent"
    >
      {profile.avatar && /^\p{Extended_Pictographic}/u.test(profile.avatar) ? profile.avatar : initial}
    </span>
  );
}

function SenderBody({ intent }: { intent: Intent }) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Chip tone="accent">Sendet</Chip>
        <MediumBadge medium={intent.original.medium} />
      </div>
      <blockquote className="border-l-2 border-line pl-3 text-lg italic leading-snug text-ink">
        „{intent.original.text}“
      </blockquote>
      {intent.isFallback && <Chip tone="urgent">Fallback-Beispiel</Chip>}
    </>
  );
}

function RecipientBody({
  intent,
  profile,
  rendering: r,
  voiceOn,
  onReplay,
}: {
  intent: Intent;
  profile: Profile;
  rendering: StageRendering | null;
  voiceOn: boolean;
  onReplay: () => void;
}) {
  if (!r) {
    return (
      <div className="flex flex-col gap-2" aria-busy>
        <Skeleton className="h-6 w-28" />
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-5 w-3/4" />
      </div>
    );
  }
  const visual = r.medium === "visual";
  const speech = r.medium === "speech";
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <MediumBadge medium={r.medium} language={profile.language} />
        {r.isFallback && <Chip tone="urgent">Fallback</Chip>}
        {speech && voiceOn && (
          <button
            type="button"
            onClick={onReplay}
            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[13px] font-medium text-accent hover:bg-accent-soft"
          >
            <MIcon name="play" size={16} /> nochmal
          </button>
        )}
      </div>

      {visual ? (
        <div className="flex flex-col gap-2">
          <p className="text-2xl font-semibold leading-tight">{intent.topic}</p>
          <p className="text-lg leading-snug" lang={r.language}>
            {r.text}
          </p>
          {intent.context.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {intent.context.map((c) => (
                <Chip key={c.label + c.value} title={c.label}>
                  <ContextIcon name={iconFor(c)} className="mr-1 inline-block size-4 align-text-bottom" />
                  <span className="sr-only">{c.label}: </span>
                  {c.value}
                </Chip>
              ))}
            </div>
          )}
        </div>
      ) : speech ? (
        <p className="text-lg leading-snug" lang={r.language}>
          <SpeakerIcon className="mr-1 inline-block align-text-bottom" />„{r.text}“
        </p>
      ) : (
        <p className={cx("leading-snug", r.length === "short" ? "text-xl font-medium" : "text-lg")} lang={r.language}>
          {r.text}
        </p>
      )}

      {r.actions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {r.actions.map((a) => (
            <span key={a.id} className="rounded-full border border-line px-3 py-1 text-[14px] font-semibold">
              {a.label}
            </span>
          ))}
        </div>
      )}
    </>
  );
}

function ReplyLine({ intent, reply, senderName }: { intent: Intent; reply?: ReplyIntent; senderName?: string }) {
  if (intent.kind === "info" && !reply) return null;
  if (!reply) {
    return (
      <p className="border-t border-line pt-3 text-[15px] text-muted">
        <Icon name="hourglass" className="mr-1 inline-block size-4 align-text-bottom" />
        Antwort an {senderName ?? "Absender"} offen
      </p>
    );
  }
  const l = replyLabel(reply, intent);
  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
      <Chip tone={l.tone} icon={l.icon}>{l.text}</Chip>
      <MediumBadge medium={reply.original.medium} compact />
      {reply.original.text && (
        <span className="min-w-0 truncate text-[14px] italic text-muted" title={reply.original.text}>
          „{reply.original.text}“
        </span>
      )}
    </div>
  );
}
