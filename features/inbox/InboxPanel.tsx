"use client";

// Eingang · System-Chat: eingehende Mail oder Anruf-Transkript → Absicht → Darstellung je Empfänger.
// Nutzt nur bestehende APIs (intent-extract, messenger/render). Speichert nichts.
import { useEffect, useState } from "react";
import type { Intent, Profile, Rendering } from "@/core/contract";
import type { RolePanelProps } from "@/core/registry/types";
import { listProfiles } from "@/core/data";
import { Button, Chip, MediumBadge, Pane } from "@/design/ui";
import { EXAMPLES, EXTERNAL_SENDER, type Source } from "./examples";
import { playVoice, unlockVoice } from "@/features/messenger/voice";
import { toVoiceRequest } from "@/features/output-voice/speech";

type Shown = Rendering & { isFallback?: boolean };
type Result = { profile: Profile; status: "loading" | "ready" | "error"; rendering?: Shown };

const SOURCE_LABEL: Record<Source, string> = { mail: "✉️ Mail", call: "📞 Anruf" };
const KIND_LABEL: Record<Intent["kind"], string> = { yes_no: "Ja/Nein-Frage", choice: "Auswahl", info: "Info" };

function formatDeadline(iso?: string) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("de-AT", { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

export function InboxPanel({ profile }: RolePanelProps) {
  const [source, setSource] = useState<Source>("mail");
  const [from, setFrom] = useState("");
  const [text, setText] = useState("");
  const [others, setOthers] = useState<Profile[]>([]);
  const [selected, setSelected] = useState<string[]>([profile.id]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [intent, setIntent] = useState<Intent | null>(null);
  const [results, setResults] = useState<Result[]>([]);
  // Eigener Tab: /r/<profil>?flags=inbox#eingang zeigt nur den Eingang (Vollbild über der Profilseite).
  const [full, setFull] = useState(false);

  useEffect(() => {
    const sync = () => setFull(window.location.hash === "#eingang");
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  function openTab() {
    const url = new URL(window.location.href);
    url.hash = "eingang";
    window.open(url.toString(), "_blank");
  }

  useEffect(() => {
    let alive = true;
    listProfiles()
      .then((ps) => {
        if (!alive) return;
        const rest = ps.filter((p) => p.id !== profile.id);
        setOthers(rest);
        // Team vorauswählen: Profile mit gleichem Id-Präfix (z. B. Seed-Team).
        const prefix = profile.id.includes("-") ? profile.id.split("-")[0] + "-" : null;
        if (prefix) setSelected((xs) => [...new Set([...xs, ...rest.filter((p) => p.id.startsWith(prefix)).map((p) => p.id)])]);
      })
      .catch((e) => console.warn("[inbox] Profile laden fehlgeschlagen", e));
    return () => {
      alive = false;
    };
  }, [profile.id]);

  const people = [profile, ...others];
  const toggle = (id: string) =>
    setSelected((xs) => (xs.includes(id) ? xs.filter((x) => x !== id) : [...xs, id]));

  async function run() {
    const recipients = people.filter((p) => selected.includes(p.id));
    if (!text.trim() || !recipients.length) return;
    setBusy(true);
    setError(null);
    setIntent(null);
    setResults([]);
    try {
      const original = { text: text.trim().slice(0, 4000), medium: source === "call" ? "speech" : "text" };
      const res = await fetch("/api/f/intent-extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ senderId: EXTERNAL_SENDER, recipientIds: recipients.map((p) => p.id), original }),
      });
      if (!res.ok) throw new Error(`Absicht erkennen fehlgeschlagen (${res.status})`);
      const found = (await res.json()) as Intent;
      setIntent(found);
      setResults(recipients.map((p) => ({ profile: p, status: "loading" })));
      // Zum Rendern nur den Kern schicken: manche Ausgaben übersetzen sonst die ganze Mail samt Signatur.
      // Die volle Mail bleibt in `found.original` für „Original-Mail zeigen“.
      const core = [found.summary, ...found.context.map((c) => `${c.label}: ${c.value}`)].join("\n");
      const forRender: Intent = { ...found, original: { ...found.original, text: core } };
      await Promise.all(
        recipients.map(async (p) => {
          try {
            const r = await fetch("/api/f/messenger/render", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ intent: forRender, profile: p, situation: p.situation }),
            });
            if (!r.ok) throw new Error(`render ${r.status}`);
            const rendering = (await r.json()) as Shown;
            setResults((xs) => xs.map((x) => (x.profile.id === p.id ? { ...x, status: "ready", rendering } : x)));
          } catch (e) {
            console.warn("[inbox] Darstellung fehlgeschlagen", e);
            setResults((xs) => xs.map((x) => (x.profile.id === p.id ? { ...x, status: "error" } : x)));
          }
        }),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Fehler");
    } finally {
      setBusy(false);
    }
  }

  const aside = (
    <div className="flex items-center gap-2">
      <Chip tone="accent">System-Chat</Chip>
      {full ? (
        <Chip
          onClick={() => {
            history.replaceState(null, "", window.location.pathname + window.location.search);
            setFull(false);
          }}
        >
          ✕ Schließen
        </Chip>
      ) : (
        <Chip onClick={openTab}>↗ Eigener Tab</Chip>
      )}
    </div>
  );

  const pane = (
    <Pane title="📥 Eingang" aside={aside} aria-label="Eingang">
      <div className="flex flex-col gap-4">
        <p className="text-sm opacity-70">
          Eingehende Mail einfügen. Meant erkennt die Absicht und zeigt sie jedem Empfänger in seiner Form
          und Sprache.
        </p>

        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map((ex) => (
            <Chip
              key={ex.id}
              onClick={() => {
                setSource(ex.source);
                setFrom(ex.from);
                setText(ex.text);
              }}
            >
              Beispiel: {ex.label}
            </Chip>
          ))}
        </div>

        <input
          className="rounded-lg border border-black/10 bg-transparent px-3 py-2 text-sm"
          placeholder="Von (z. B. Kunde)"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
        />
        <textarea
          className="min-h-40 rounded-lg border border-black/10 bg-transparent px-3 py-2 text-sm"
          placeholder="Mail hier einfügen …"
          value={text}
          maxLength={4000}
          onChange={(e) => setText(e.target.value)}
        />

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm opacity-70">Weiterleiten an:</span>
          {people.map((p) => (
            <Chip key={p.id} onClick={() => toggle(p.id)} selected={selected.includes(p.id)}>
              {p.name} · {p.language}
            </Chip>
          ))}
        </div>

        <div>
          <Button onClick={run} disabled={busy || !text.trim() || !selected.length}>
            {busy ? "Verarbeite …" : "Absicht erkennen & zustellen"}
          </Button>
        </div>

        {error && <p className="text-sm text-urgent">{error}</p>}

        {intent && (
          <div className="rounded-xl bg-surface-2 p-4 text-sm">
            <div className="mb-2 flex flex-wrap gap-2">
              <Chip>{SOURCE_LABEL[source]}{from ? ` · ${from}` : ""}</Chip>
              <Chip tone="accent">{KIND_LABEL[intent.kind]}</Chip>
              {intent.deadline && <Chip tone="urgent">Frist {formatDeadline(intent.deadline)}</Chip>}
              <Chip>Ton: {intent.emotion.label}</Chip>
              {intent.isFallback && <Chip tone="urgent">Fallback (kein LLM)</Chip>}
            </div>
            <p className="font-semibold">{intent.topic}</p>
            <p>{intent.summary}</p>
            {intent.context.length > 0 && (
              <ul className="mt-2 list-disc pl-5 opacity-80">
                {intent.context.map((c, i) => (
                  <li key={i}>
                    {c.label}: {c.value}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {results.length > 0 && (
          <div className="flex flex-col gap-3">
            <h3 className="text-sm font-medium uppercase opacity-60">So kommt es an</h3>
            {results.map(({ profile: p, status, rendering }) => (
              <div key={p.id} className="rounded-xl border border-black/10 p-4">
                <div className="mb-2 flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-semibold">{p.name}</span>
                  <span className="opacity-60">
                    {p.language} · {p.situation}
                  </span>
                  {rendering && <MediumBadge medium={rendering.medium} language={rendering.language} />}
                  {rendering?.isFallback && <Chip tone="urgent">Fallback</Chip>}
                </div>
                {status === "loading" && <p className="text-sm opacity-60">Wird aufbereitet …</p>}
                {status === "error" && <p className="text-sm text-urgent">Darstellung fehlgeschlagen.</p>}
                {rendering && <Delivered rendering={rendering} intent={intent} />}
              </div>
            ))}
          </div>
        )}
      </div>
    </Pane>
  );

  if (!full) return pane;
  return (
    <div className="fixed inset-0 z-50 overflow-auto bg-bg">
      <div className="mx-auto w-full max-w-3xl p-6">{pane}</div>
    </div>
  );
}

const HOW: Record<string, string> = {
  "output-voice": "🔊 als Sprachnachricht",
  "output-visual": "🃏 als Entscheidungskarte",
  "output-buttons": "⚡ als Kurzzeile mit Knöpfen",
  "output-chat": "💬 als Nachricht",
};

/** Wie die Mail bei einem Empfänger ankommt – je nach gewähltem OutputAdapter (gleiche Logik wie im Messenger). */
function Delivered({ rendering, intent }: { rendering: Shown; intent: Intent | null }) {
  const [playing, setPlaying] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const actions =
    rendering.actions.length > 0 ? (
      <div className="mt-3 flex flex-wrap gap-2">
        {rendering.actions.map((a) => (
          <Button key={a.id} size="sm" variant="secondary">
            {a.label}
          </Button>
        ))}
      </div>
    ) : null;

  let body;
  if (rendering.adapterId === "output-voice") {
    body = (
      <div className="flex flex-col gap-2">
        <Button
          size="sm"
          onClick={async () => {
            unlockVoice();
            setPlaying(true);
            try {
              await playVoice(toVoiceRequest(rendering));
            } finally {
              setPlaying(false);
            }
          }}
        >
          {playing ? "🔊 Spielt …" : "▶ Anhören"}
        </Button>
        <p lang={rendering.language} className="text-sm opacity-70">
          „{rendering.text}“
        </p>
      </div>
    );
  } else if (rendering.adapterId === "output-visual") {
    body = (
      <div className="rounded-xl bg-surface-2 p-4">
        <p lang={rendering.language} className="text-xl font-semibold">
          {rendering.text}
        </p>
        {intent && intent.context.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {intent.context.slice(0, 3).map((c, i) => (
              <Chip key={i}>
                {c.icon ?? "•"} {c.value}
              </Chip>
            ))}
          </div>
        )}
      </div>
    );
  } else {
    body = (
      <p
        lang={rendering.language}
        className={rendering.adapterId === "output-buttons" ? "text-lg font-medium" : "whitespace-pre-line"}
      >
        {rendering.text}
      </p>
    );
  }

  return (
    <div>
      <p className="mb-2 text-xs opacity-60">{HOW[rendering.adapterId] ?? "als Nachricht"}</p>
      {body}
      {actions}
      {intent && (
        <div className="mt-2">
          <button type="button" className="text-xs opacity-60 hover:underline" onClick={() => setShowOriginal((v) => !v)}>
            {showOriginal ? "Original ausblenden" : "Original-Mail zeigen"}
          </button>
          {showOriginal && (
            <pre className="mt-2 max-h-60 overflow-auto whitespace-pre-wrap rounded-lg bg-surface-2 p-3 text-xs">
              {intent.original.text}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}
