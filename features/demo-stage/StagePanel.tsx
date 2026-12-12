"use client";
// demo-stage · Bühnen-Panel: eine Live-Kachel pro Teilnehmer, Verlauf, Reset, „Ton auf Stage“.
// Keine Personennamen im Code – alles kommt aus Profilen und Intents.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Intent, Profile, ReplyIntent } from "@/core/contract";
import { getDataMode, listIntents, listProfiles, listReplies, onIntent, onLocalReset, onProfile, onReply } from "@/core/data";
import type { StagePanelProps } from "@/core/registry/types";
import { Button, Chip } from "@/design/ui";
import { VoicePlayer } from "@/features/output-voice/client/player";
import { SpeakerIcon } from "@/features/output-voice/SpeakerIcon";
import { toVoiceRequest } from "@/features/output-voice/speech";
import { headline, latestByPerson } from "./replies";
import { getStageResetAt, isAfterReset, onStageReset, setStageResetAt } from "./reset";
import type { StageRendering } from "./render";
import { ParticipantTile } from "./ParticipantTile";

const HISTORY = 6;

function mergeById<T extends { id: string }>(list: T[], updates: T[]): T[] {
  const out = [...list];
  for (const u of updates) {
    const i = out.findIndex((x) => x.id === u.id);
    if (i >= 0) out[i] = u;
    else out.push(u);
  }
  return out;
}

const newestFirst = (a: Intent, b: Intent) => b.createdAt.localeCompare(a.createdAt);

type Conn = "loading" | "live" | "offline";

export function StagePanel({ profiles: initialProfiles }: StagePanelProps) {
  const [profiles, setProfiles] = useState<Profile[]>(initialProfiles);
  const [intents, setIntents] = useState<Intent[]>([]);
  const [replies, setReplies] = useState<ReplyIntent[]>([]);
  const [resetAt, setResetAt] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [conn, setConn] = useState<Conn>("loading");
  const [mode, setMode] = useState<string>("");
  const [freshId, setFreshId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [mounted, setMounted] = useState(false);

  // ── Daten laden + live halten ──────────────────────────────────────────────
  useEffect(() => {
    setMounted(true);
    setResetAt(getStageResetAt());
    let alive = true;
    try {
      setMode(getDataMode());
    } catch {
      setMode("");
    }

    listProfiles()
      .then((ps) => alive && ps.length && setProfiles((cur) => mergeById(cur, ps)))
      .catch(() => undefined);

    // Hängt die Datenschicht (offline), nicht ewig „lädt“ zeigen.
    const slow = window.setTimeout(() => alive && setConn((c) => (c === "loading" ? "offline" : c)), 5000);
    listIntents(30)
      .then((xs) => {
        if (!alive) return;
        setIntents((cur) => mergeById(cur, xs).sort(newestFirst));
        setConn("live");
      })
      .catch((e) => {
        console.warn("[demo-stage] Intents laden fehlgeschlagen", e);
        if (alive) setConn("offline");
      });

    const stops: Array<() => void> = [];
    const safe = (fn: () => () => void) => {
      try {
        stops.push(fn());
      } catch (e) {
        console.warn("[demo-stage] Live-Updates nicht verfügbar", e);
      }
    };
    safe(() =>
      onIntent((i) => {
        setIntents((cur) => mergeById(cur, [i]).sort(newestFirst));
        setFreshId(i.id);
        setSelectedId(null); // neue Nachricht → Bühne springt auf die neueste
        setConn("live");
      }),
    );
    safe(() => onReply((r) => setReplies((cur) => mergeById(cur, [r]))));
    safe(() => onProfile((p) => setProfiles((cur) => mergeById(cur, [p]))));
    safe(() =>
      onLocalReset(() => {
        setIntents([]);
        setReplies([]);
        setProfiles(initialProfiles);
      }),
    );
    safe(() =>
      onStageReset((at) => {
        setResetAt(at);
        setSelectedId(null);
      }),
    );

    return () => {
      alive = false;
      window.clearTimeout(slow);
      stops.forEach((stop) => stop());
    };
  }, [initialProfiles]);

  useEffect(() => {
    if (!freshId) return;
    const t = window.setTimeout(() => setFreshId(null), 3000);
    return () => window.clearTimeout(t);
  }, [freshId]);

  const visible = useMemo(() => intents.filter((i) => isAfterReset(i.createdAt, resetAt)), [intents, resetAt]);
  const current = visible.find((i) => i.id === selectedId) ?? visible[0] ?? null;

  // Antworten zur gezeigten Nachricht nachladen (live kommen sie über onReply).
  useEffect(() => {
    if (!current) return;
    let alive = true;
    listReplies(current.id)
      .then((rs) => alive && setReplies((cur) => mergeById(cur, rs)))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [current?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const latest = useMemo(
    () => (current ? latestByPerson(replies, current.id) : new Map<string, ReplyIntent>()),
    [replies, current],
  );
  const sender = current ? profiles.find((p) => p.id === current.senderId) : undefined;

  // Reihenfolge: Absender zuerst, dann Empfänger, dann der Rest.
  const ordered = useMemo(() => {
    if (!current) return profiles;
    const rank = (p: Profile) => (p.id === current.senderId ? 0 : current.recipientIds.includes(p.id) ? 1 : 2);
    return [...profiles].sort((a, b) => rank(a) - rank(b));
  }, [profiles, current]);

  // ── Ton auf Stage ──────────────────────────────────────────────────────────
  const playerRef = useRef<VoicePlayer | null>(null);
  const spoken = useRef(new Set<string>());
  const [voiceSince, setVoiceSince] = useState<number | null>(null);
  const [voiceNote, setVoiceNote] = useState("");

  const toggleVoice = () => {
    if (voiceSince) {
      playerRef.current?.stop();
      setVoiceSince(null);
      setVoiceNote("");
      return;
    }
    const player = (playerRef.current ??= new VoicePlayer());
    // unlock() muss synchron im Klick laufen.
    player.unlock().then(
      () => setVoiceNote(""),
      () => setVoiceNote("Browser blockiert Ton – bitte nochmal klicken."),
    );
    setVoiceSince(Date.now());
  };

  /** Spielt eine Sprachausgabe am Beamer ab – jede (Intent, Profil, Situation) nur einmal automatisch. */
  const speak = useCallback(
    (key: string, r: StageRendering, intent: Intent, manual = false) => {
      const player = playerRef.current;
      if (!player || !voiceSince) return;
      if (!manual && (spoken.current.has(key) || r.resolvedAt < voiceSince)) return;
      spoken.current.add(key);
      const from = profiles.find((p) => p.id === intent.senderId);
      void player.speak(toVoiceRequest(r, from)).then((res) => {
        if (res.via === "none") setVoiceNote(`Ton nicht abgespielt (${res.reason ?? "unbekannt"})`);
        else setVoiceNote("");
      });
    },
    [voiceSince, profiles],
  );

  // ── Reset ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!confirmReset) return;
    const t = window.setTimeout(() => setConfirmReset(false), 4000);
    return () => window.clearTimeout(t);
  }, [confirmReset]);

  const reset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    setConfirmReset(false);
    playerRef.current?.stop();
    spoken.current.clear();
    setStageResetAt(new Date().toISOString());
  };

  const formatTime = (iso: string) =>
    mounted
      ? new Date(iso).toLocaleTimeString("de-AT", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Vienna" })
      : "";

  return (
    <div className="stage-root flex flex-col gap-5">
      {/* Auf dem Beamer volle Breite und ganz oben: ohne Scrollen sichtbar. */}
      <style>{`section[data-feature="demo-stage"]{grid-column:1/-1;order:-1}`}</style>

      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-[13px] font-semibold uppercase tracking-wider text-muted">Bei allen angekommen</h2>
          <ConnChip conn={conn} mode={mode} />
          {current && sender && (
            <Chip tone="accent">
              {sender.name}: {headline(current, latest, profiles)}
            </Chip>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {voiceNote && <span className="text-[13px] text-urgent">{voiceNote}</span>}
          <Button
            variant={voiceSince ? "primary" : "secondary"}
            size="sm"
            onClick={toggleVoice}
            aria-pressed={!!voiceSince}
            title="Sprachausgaben am Beamer-Laptop abspielen"
          >
            <SpeakerIcon active={!!voiceSince} />
            {voiceSince ? "Ton auf Stage: an" : "Ton auf Stage"}
          </Button>
          {resetAt && (
            <Button variant="ghost" size="sm" onClick={() => setStageResetAt(null)} title="Ausgeblendeten Verlauf wieder zeigen">
              Verlauf zurückholen
            </Button>
          )}
          <Button
            variant={confirmReset ? "primary" : "secondary"}
            size="sm"
            onClick={reset}
            style={confirmReset ? { background: "var(--urgent)", color: "var(--on-accent)" } : undefined}
          >
            {confirmReset ? "Wirklich leeren?" : "Reset"}
          </Button>
        </div>
      </header>

      <ul className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr))]">
        {ordered.length === 0 && (
          <li className="rounded-xl border-2 border-dashed border-line p-8 text-center text-muted">
            Noch keine Teilnehmer – Seed „Demo-Team“ laden oder Profile anlegen.
          </li>
        )}
        {ordered.map((p) => (
          <ParticipantTile
            key={p.id}
            profile={p}
            intent={current}
            sender={sender}
            reply={latest.get(p.id)}
            fresh={!!current && current.id === freshId}
            voiceOn={!!voiceSince}
            onSpeak={speak}
          />
        ))}
      </ul>

      {visible.length > 0 ? (
        <nav aria-label="Verlauf" className="flex flex-wrap items-center gap-2">
          <span className="text-[13px] font-semibold uppercase tracking-wider text-muted">Verlauf</span>
          {visible.slice(0, HISTORY).map((i) => (
            <Chip
              key={i.id}
              onClick={() => setSelectedId(i.id)}
              selected={i.id === current?.id}
              title={i.summary}
            >
              {formatTime(i.createdAt)} · {i.topic}
            </Chip>
          ))}
          {visible.length > HISTORY && <span className="text-[13px] text-muted">+{visible.length - HISTORY}</span>}
        </nav>
      ) : (
        <p className="text-[15px] text-muted">
          {resetAt ? "Verlauf geleert – " : ""}Wartet auf die erste Nachricht. Sie erscheint hier live bei allen Teilnehmern.
        </p>
      )}
    </div>
  );
}

function ConnChip({ conn, mode }: { conn: Conn; mode: string }) {
  if (conn === "loading") return <Chip>Verbindet …</Chip>;
  if (conn === "offline") return <Chip tone="urgent" title="Datenbank nicht erreichbar – Live-Updates kommen, sobald sie wieder da ist">Offline</Chip>;
  return (
    <Chip tone="accent" title={mode === "local" ? "Lokaler Modus: Tabs in diesem Browser" : "Supabase Realtime"}>
      ● Live{mode === "local" ? " · lokal" : ""}
    </Chip>
  );
}
