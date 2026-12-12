"use client";
// messenger · Datenhaken: Profile, Nachrichten (gesendet + empfangen), Antworten, Darstellungen – live.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Intent, Original, Profile, RenderAction, Rendering, ReplyIntent } from "@/core/contract";
import {
  createIntent,
  createReply,
  listIntentsFor,
  listIntentsFrom,
  listProfiles,
  listReplies,
  onIntent,
  onLocalReset,
  onProfile,
  onReply,
  updateProfile,
  upsertProfiles,
} from "@/core/data";
import { SEED_PROFILES } from "./seed";

export type Shown = Rendering & { isFallback?: boolean };
export type RenderState = { status: "loading" } | { status: "ready"; rendering: Shown } | { status: "error" };

/** Lokale Nachricht, die noch nicht gespeichert ist (optimistisch). */
export type Pending = {
  tempId: string;
  members: string[];
  original: Original;
  createdAt: string;
  status: "sending" | "failed";
};

const byTime = <T extends { createdAt: string }>(a: T, b: T) => a.createdAt.localeCompare(b.createdAt);

function upsertById<T extends { id: string }>(list: T[], item: T): T[] {
  const i = list.findIndex((x) => x.id === item.id);
  if (i === -1) return [...list, item];
  const next = list.slice();
  next[i] = item;
  return next;
}

const renderKey = (intentId: string, p: Profile) => `${intentId}|${p.id}|${p.situation}|${p.language}`;
const STORE = "meant.render.";

function readCached(key: string): Shown | null {
  try {
    const raw = localStorage.getItem(STORE + key);
    return raw ? (JSON.parse(raw) as Shown) : null;
  } catch {
    return null;
  }
}

/** Seed-Profile nur anlegen, wenn sie fehlen – vorhandene (z. B. Situation) bleiben unverändert, nur die Stimme wird nachgezogen. */
async function ensureSeed(existing: Profile[]): Promise<Profile[]> {
  for (const seed of SEED_PROFILES) {
    const cur = existing.find((p) => p.id === seed.id);
    if (cur && seed.voiceId && cur.voiceId !== seed.voiceId) {
      try {
        Object.assign(cur, await updateProfile(seed.id, { voiceId: seed.voiceId }));
      } catch (e) {
        console.warn("[messenger] Stimme nicht aktualisiert", e);
      }
    }
  }
  const have = new Set(existing.map((p) => p.id));
  const missing = SEED_PROFILES.filter((p) => !have.has(p.id));
  if (!missing.length) return existing;
  try {
    const saved = await upsertProfiles(missing);
    return [...existing, ...saved];
  } catch (e) {
    console.warn("[messenger] Seed nicht gespeichert, nutze lokal", e);
    return [...existing, ...missing];
  }
}

/** Notfall, wenn intent-extract nicht antwortet: Nachricht trotzdem zustellen, als Original markiert. */
function fallbackIntent(senderId: string, recipientIds: string[], original: Original): Intent {
  const text = original.text.trim();
  return {
    id: crypto.randomUUID(),
    kind: "info",
    topic: text.slice(0, 48),
    summary: text,
    context: [],
    emotion: { label: "neutral", intensity: 0 },
    original,
    language: original.language ?? "de",
    senderId,
    recipientIds,
    createdAt: new Date().toISOString(),
    isFallback: true,
  };
}

export function useMessenger(meId: string | null) {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [intents, setIntents] = useState<Intent[]>([]);
  const [replies, setReplies] = useState<ReplyIntent[]>([]);
  const [pending, setPending] = useState<Pending[]>([]);
  const [renders, setRenders] = useState<Record<string, RenderState>>({});
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inflight = useRef(new Set<string>());
  const intentIds = useRef(new Set<string>());

  useEffect(() => {
    intentIds.current = new Set(intents.map((i) => i.id));
  }, [intents]);

  const load = useCallback(async () => {
    try {
      const ps = await ensureSeed(await listProfiles());
      setProfiles(ps);
      if (!meId) {
        setLoaded(true);
        return;
      }
      const [inbox, outbox] = await Promise.all([listIntentsFor(meId, 60), listIntentsFrom(meId, 60)]);
      const all = new Map<string, Intent>();
      for (const i of [...inbox, ...outbox]) all.set(i.id, i);
      const list = [...all.values()].sort(byTime);
      setIntents(list);
      const rs = await Promise.all(list.slice(-40).map((i) => listReplies(i.id).catch(() => [])));
      setReplies(rs.flat().sort(byTime));
      setError(null);
    } catch (e) {
      console.warn("[messenger] Laden fehlgeschlagen", e);
      setError("Keine Verbindung. Wir versuchen es weiter.");
    } finally {
      setLoaded(true);
    }
  }, [meId]);

  useEffect(() => {
    void load();
  }, [load]);

  // Live: neue Nachrichten, Antworten, Profiländerungen (z. B. Situation).
  useEffect(() => {
    const offIntent = onIntent((i) => {
      if (!meId || (i.senderId !== meId && !i.recipientIds.includes(meId))) return;
      setIntents((xs) => upsertById(xs, i).sort(byTime));
    });
    const offReply = onReply((r) => {
      if (!intentIds.current.has(r.intentId)) return;
      setReplies((xs) => upsertById(xs, r).sort(byTime));
    });
    const offProfile = onProfile((p) => setProfiles((xs) => upsertById(xs, p)));
    const offReset = onLocalReset(() => void load());
    return () => {
      offIntent();
      offReply();
      offProfile();
      offReset();
    };
  }, [meId, load]);

  const people = useMemo(() => new Map(profiles.map((p) => [p.id, p])), [profiles]);
  const me = meId ? people.get(meId) ?? null : null;

  /** Darstellung eines Intents für ein Profil holen (Cache: Speicher → localStorage → Server). */
  const ensureRendering = useCallback(async (intent: Intent, profile: Profile) => {
    const key = renderKey(intent.id, profile);
    if (inflight.current.has(key)) return;
    inflight.current.add(key);
    const cached = readCached(key);
    if (cached) {
      setRenders((r) => ({ ...r, [key]: { status: "ready", rendering: cached } }));
      return;
    }
    setRenders((r) => ({ ...r, [key]: { status: "loading" } }));
    try {
      const res = await fetch("/api/f/messenger/render", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ intent, profile, situation: profile.situation }),
      });
      if (!res.ok) throw new Error(`render ${res.status}`);
      const rendering = (await res.json()) as Shown;
      if (!rendering.isFallback) {
        try {
          localStorage.setItem(STORE + key, JSON.stringify(rendering));
        } catch {}
      }
      setRenders((r) => ({ ...r, [key]: { status: "ready", rendering } }));
    } catch (e) {
      console.warn("[messenger] Darstellung fehlgeschlagen", e);
      inflight.current.delete(key);
      setRenders((r) => ({ ...r, [key]: { status: "error" } }));
    }
  }, []);

  const renderingFor = useCallback(
    (intent: Intent, profile: Profile): RenderState | undefined => renders[renderKey(intent.id, profile)],
    [renders],
  );

  const send = useCallback(
    async (members: string[], original: Original, retryOf?: string) => {
      if (!meId) return;
      const recipientIds = members.filter((m) => m !== meId);
      const tempId = retryOf ?? `tmp-${crypto.randomUUID()}`;
      const entry: Pending = { tempId, members, original, createdAt: new Date().toISOString(), status: "sending" };
      setPending((xs) => [...xs.filter((x) => x.tempId !== tempId), entry]);
      try {
        let intent: Intent;
        try {
          const res = await fetch("/api/f/intent-extract", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ senderId: meId, recipientIds, original }),
          });
          if (!res.ok) throw new Error(`intent-extract ${res.status}`);
          intent = (await res.json()) as Intent;
        } catch (e) {
          console.warn("[messenger] intent-extract nicht verfügbar, sende Original", e);
          intent = fallbackIntent(meId, recipientIds, original);
        }
        const saved = await createIntent({ ...intent, original, senderId: meId, recipientIds });
        setIntents((xs) => upsertById(xs, saved).sort(byTime));
        setPending((xs) => xs.filter((x) => x.tempId !== tempId));
      } catch (e) {
        console.warn("[messenger] Senden fehlgeschlagen", e);
        setPending((xs) => xs.map((x) => (x.tempId === tempId ? { ...x, status: "failed" } : x)));
      }
    },
    [meId],
  );

  const answer = useCallback(
    async (intent: Intent, action: RenderAction) => {
      if (!me) return;
      const original: Original = { text: action.label, medium: "button", language: me.language };
      const optimistic: ReplyIntent = {
        id: `tmp-${crypto.randomUUID()}`,
        intentId: intent.id,
        fromId: me.id,
        answer: action.answer,
        optionId: action.optionId,
        original,
        createdAt: new Date().toISOString(),
      };
      setReplies((xs) => [...xs, optimistic]);
      try {
        let reply: Omit<ReplyIntent, "id" | "createdAt"> = optimistic;
        try {
          const res = await fetch("/api/f/reply-intent", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ intent, fromId: me.id, original, answer: action.answer, optionId: action.optionId }),
          });
          if (res.ok) reply = { ...((await res.json()) as ReplyIntent), original };
        } catch {}
        const { id: _id, createdAt: _at, ...rest } = reply as ReplyIntent;
        const saved = await createReply(rest);
        setReplies((xs) => upsertById(xs.filter((x) => x.id !== optimistic.id), saved).sort(byTime));
      } catch (e) {
        console.warn("[messenger] Antwort fehlgeschlagen", e);
        setReplies((xs) => xs.filter((x) => x.id !== optimistic.id));
        throw e;
      }
    },
    [me],
  );

  return {
    loaded,
    error,
    me,
    people,
    profiles,
    intents,
    replies,
    pending,
    send,
    answer,
    ensureRendering,
    renderingFor,
    setProfiles,
  };
}

export type MessengerApi = ReturnType<typeof useMessenger>;
