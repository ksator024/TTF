"use client";
// demo-regie · Beamer-Seite /demo: links der Absender (Fabio), rechts der Empfänger (Franz), beide als echter Messenger im Rahmen.
// Fabio tippt selbst, jeder Tastendruck schreibt aber den vorbereiteten Text. Franz läuft im Autopilot:
// Sprachmemo spielt, Ja wird selbst getippt, danach schaltet die Seite Franz in die nächste Situation.
import { useCallback, useEffect, useRef, useState } from "react";
import type { Intent, Profile } from "@/core/contract";
import { getProfile, onIntent, onReply, setSituation, upsertProfiles } from "@/core/data";
import { DEMO_VOICE } from "@/features/messenger/seed";
import { DEFAULT_SCRIPT, SCENES, type Scene } from "./script";

const CHARS_PER_KEY = 3;
const ANSWER_DELAY = 3000;
const NEXT_DELAY = 3000;
const PHONE = { w: 390, h: 844 };

type Log = { t: number; text: string };

function params() {
  const q = new URLSearchParams(window.location.search);
  return { from: q.get("von") || "m-fabio", to: q.get("an") || "m-franz" };
}

/** Wert in ein React-kontrolliertes Feld schreiben (nativer Setter + input-Event). */
function setInputValue(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), "value")?.set;
  setter?.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function waitFor<T>(fn: () => T | null | undefined | false, ms = 15000, every = 200): Promise<T | null> {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try {
      const v = fn();
      if (v) return v;
    } catch {
      /* Rahmen lädt noch */
    }
    await sleep(every);
  }
  return null;
}

/** Im Messenger-Rahmen den 1:1-Chat mit `name` öffnen (wie ein Tipp: Neuer Chat → Name → Starten). */
async function openChat(frame: HTMLIFrameElement | null, name: string): Promise<boolean> {
  const doc = () => frame?.contentDocument ?? null;
  const plus = await waitFor(() => doc()?.querySelector<HTMLButtonElement>('button[aria-label="Neuer Chat"]'));
  if (!plus) return false;
  plus.click();
  const person = await waitFor(() =>
    [...(doc()?.querySelectorAll<HTMLButtonElement>('[role="dialog"] li button') ?? [])].find(
      (b) => b.querySelector("span span")?.textContent?.trim() === name,
    ),
  );
  if (!person) return false;
  person.click();
  await sleep(150);
  const start = [...(doc()?.querySelectorAll<HTMLButtonElement>('[role="dialog"] button') ?? [])].find((b) => b.textContent?.trim() === "Starten");
  start?.click();
  return !!(await waitFor(() => doc()?.querySelector('input[placeholder="Nachricht"]'), 4000));
}

export function DemoRegie() {
  const [ids, setIds] = useState<{ from: string; to: string } | null>(null);
  const [script] = useState(DEFAULT_SCRIPT);
  const [scene, setScene] = useState(-1); // -1 = vor dem Start, SCENES.length-1 = Normal
  const [auto, setAuto] = useState(true);
  const [log, setLog] = useState<Log[]>([]);
  const [busy, setBusy] = useState(false);
  const [scale, setScale] = useState(1);
  const left = useRef<HTMLIFrameElement>(null);
  const right = useRef<HTMLIFrameElement>(null);
  const sceneRef = useRef(scene);
  const autoRef = useRef(auto);
  const typed = useRef(0);
  const handled = useRef(new Set<string>());
  useEffect(() => {
    sceneRef.current = scene;
    autoRef.current = auto;
  }, [scene, auto]);

  const say = useCallback((text: string) => setLog((l) => [...l.slice(-5), { t: Date.now(), text }]), []);

  useEffect(() => {
    const t = setTimeout(() => setIds(params()), 0);
    return () => clearTimeout(t);
  }, []);

  // Beide Handys so groß wie möglich, ohne zu scrollen.
  useEffect(() => {
    const fit = () => setScale(Math.max(0.5, Math.min((window.innerHeight - 150) / PHONE.h, (window.innerWidth / 2 - 60) / PHONE.w)));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  /* ---------- Szene setzen ---------- */
  const goto = useCallback(
    async (i: number) => {
      if (!ids) return;
      const s: Scene | undefined = SCENES[i];
      if (!s) return;
      setScene(i);
      sceneRef.current = i;
      typed.current = 0;
      try {
        await setSituation(ids.to, s.situation);
        say(`Franz → ${s.label}`);
      } catch (e) {
        say(`Umschalten fehlgeschlagen: ${(e as Error).message}`);
      }
    },
    [ids, say],
  );

  const next = useCallback(() => {
    const i = sceneRef.current + 1;
    if (i < SCENES.length) void goto(i);
  }, [goto]);

  /* ---------- Start ---------- */
  const start = async () => {
    if (!ids) return;
    setBusy(true);
    // Ton im Franz-Rahmen freigeben: der Klick hier gilt als Nutzeraktion, der Messenger hört auf den ersten Klick.
    try {
      right.current?.contentWindow?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    } catch {
      /* egal */
    }
    try {
      const [a, b] = await Promise.all([getProfile(ids.from), getProfile(ids.to)]);
      const missing: Profile[] = [];
      if (!a) missing.push({ id: ids.from, name: "Fabio", language: "en", needs: ["text", "audio"], verbosity: "short", situation: "default", voiceId: DEMO_VOICE });
      if (!b) missing.push({ id: ids.to, name: "Franz", language: "de", needs: ["text"], verbosity: "short", situation: "default" });
      if (missing.length) {
        await upsertProfiles(missing);
        say(`Profile angelegt: ${missing.map((p) => p.name).join(", ")}`);
        left.current?.contentWindow?.location.reload();
        right.current?.contentWindow?.location.reload();
        await sleep(2500);
      }
      await setSituation(ids.to, "default");
      const [pa, pb] = await Promise.all([getProfile(ids.from), getProfile(ids.to)]);
      const okA = await openChat(left.current, pb?.name ?? "Franz");
      const okB = await openChat(right.current, pa?.name ?? "Fabio");
      if (!okA || !okB) say("Chat nicht automatisch geöffnet – bitte von Hand antippen.");
      left.current?.contentDocument?.querySelector<HTMLInputElement>('input[placeholder="Nachricht"]')?.focus();
      await sleep(1200);
      await goto(0);
    } catch (e) {
      say(`Start fehlgeschlagen: ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  /* ---------- Fabio tippt: jeder Tastendruck schreibt den vorbereiteten Text ---------- */
  useEffect(() => {
    const frame = left.current;
    if (!frame) return;
    let win: Window | null = null;
    const onKey = (e: KeyboardEvent) => {
      const input = e.target as HTMLInputElement | null;
      if (!input || input.tagName !== "INPUT" || input.placeholder !== "Nachricht") return;
      const text = script[sceneRef.current];
      if (!text || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Enter") {
        if (typed.current < text.length) {
          e.preventDefault();
          typed.current = text.length;
          setInputValue(input, text);
        }
        return; // komplett → Formular sendet wie immer
      }
      if (e.key === "Backspace") {
        e.preventDefault();
        typed.current = Math.max(0, typed.current - CHARS_PER_KEY);
        setInputValue(input, text.slice(0, typed.current));
        return;
      }
      if (e.key.length !== 1) return;
      e.preventDefault();
      // Falls Fabio die Nachricht schon gesendet hat, fängt der Text neu an.
      if (input.value.length < typed.current) typed.current = 0;
      typed.current = Math.min(text.length, typed.current + CHARS_PER_KEY);
      setInputValue(input, text.slice(0, typed.current));
    };
    const attach = () => {
      win?.removeEventListener("keydown", onKey, true);
      win = frame.contentWindow;
      win?.addEventListener("keydown", onKey, true);
    };
    attach();
    frame.addEventListener("load", attach);
    return () => {
      frame.removeEventListener("load", attach);
      win?.removeEventListener("keydown", onKey, true);
    };
  }, [script, ids]);

  /* ---------- Autopilot Franz ---------- */
  useEffect(() => {
    if (!ids) return;
    const doc = () => right.current?.contentDocument ?? null;

    const answer = async (intent: Intent) => {
      const s = SCENES[sceneRef.current];
      if (!s || !autoRef.current) return;
      if (s.situation === "driving") {
        say("Sprachmemo spielt …");
        // Warten bis das Memo läuft und wieder fertig ist (oder höchstens 25 s).
        const started = await waitFor(() => doc()?.querySelector('button[aria-label="Anhalten"]'), 8000);
        if (!started) {
          // Autoplay blockiert → selbst auf ▶ tippen.
          [...(doc()?.querySelectorAll<HTMLButtonElement>('button[aria-label^="Sprachnachricht von"]') ?? [])].pop()?.click();
          say("Memo per ▶ gestartet");
          await waitFor(() => doc()?.querySelector('button[aria-label="Anhalten"]'), 6000);
        }
        await waitFor(() => !doc()?.querySelector('button[aria-label="Anhalten"]'), 25000, 300);
        say("Memo fertig");
        await sleep(NEXT_DELAY);
        if (autoRef.current && SCENES[sceneRef.current] === s) next();
        return;
      }
      if (!s.autoAnswer) return;
      // Ja-Knopf der neuesten eingehenden Nachricht suchen (Zeile oder Karte).
      const yes = await waitFor(() => {
        const btns = [...(doc()?.querySelectorAll<HTMLButtonElement>("main button") ?? [])].filter(
          (b) => /^(👍\s*)?Ja\b/.test(b.textContent?.trim() ?? "") && !b.closest("footer") && !b.closest("header"),
        );
        return btns[btns.length - 1];
      }, 20000);
      if (!yes) {
        say("Kein Ja-Knopf gefunden – bitte von Hand antworten.");
        return;
      }
      say(`Antwortet in ${ANSWER_DELAY / 1000} s …`);
      await sleep(ANSWER_DELAY);
      if (!autoRef.current) return;
      yes.click();
      say(`Antwort: Ja ✓ (${intent.topic || "Nachricht"})`);
    };

    const offIntent = onIntent((i) => {
      if (i.senderId !== ids.from || !i.recipientIds.includes(ids.to) || handled.current.has(i.id)) return;
      if (Date.now() - new Date(i.createdAt).getTime() > 60_000) return;
      handled.current.add(i.id);
      typed.current = 0;
      say("Neue Nachricht von Fabio");
      void answer(i);
    });
    const offReply = onReply((r) => {
      if (r.fromId !== ids.to || handled.current.has(r.id)) return;
      handled.current.add(r.id);
      const s = SCENES[sceneRef.current];
      if (!s?.autoAnswer || !autoRef.current) return;
      setTimeout(() => {
        if (autoRef.current && SCENES[sceneRef.current] === s) next();
      }, NEXT_DELAY + 1000);
    });
    return () => {
      offIntent();
      offReply();
    };
  }, [ids, next, say]);

  if (!ids) return null;
  const cur = SCENES[scene];
  const src = (id: string) => `/app?als=${encodeURIComponent(id)}`;

  return (
    <main className="flex h-dvh flex-col overflow-hidden bg-bg text-ink">
      <header className="flex h-[84px] flex-none items-center gap-4 border-b border-line bg-surface px-8">
        <span className="font-brand text-[34px] font-bold tracking-[-.02em]">
          meant<span className="text-accent">.</span>
        </span>
        <ol className="ml-6 flex gap-3" aria-label="Szenen">
          {SCENES.map((s, i) => (
            <li key={s.situation}>
              <button
                type="button"
                onClick={() => void goto(i)}
                aria-current={i === scene ? "step" : undefined}
                className={
                  "flex h-12 items-center gap-2.5 rounded-full pl-1.5 pr-5 text-[19px] font-semibold transition-colors duration-[var(--dur-base)] " +
                  (i === scene ? "bg-brand-green text-white" : i < scene ? "bg-accent-soft text-accent" : "bg-surface-2 text-muted")
                }
              >
                <span className={"flex h-9 w-9 items-center justify-center rounded-full text-[16px] " + (i === scene ? "bg-brand-dot text-brand-green" : "bg-surface")}>
                  {i < SCENES.length - 1 ? i + 1 : "J"}
                </span>
                {s.label}
              </button>
            </li>
          ))}
        </ol>
        <span className="ml-auto flex items-center gap-3 text-[14px]">
          {scene < 0 ? (
            <button type="button" onClick={start} disabled={busy} className="h-11 rounded-full bg-accent px-5 font-semibold text-on-accent disabled:opacity-60">
              {busy ? "Bereitet vor …" : "▶ Demo starten"}
            </button>
          ) : (
            <button type="button" onClick={() => setAuto((a) => !a)} className="h-11 rounded-full border border-line bg-surface px-4 font-medium">
              {auto ? "Autopilot an" : "Autopilot aus"}
            </button>
          )}
        </span>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-2">
        {[
          { ref: left, id: ids.from, name: "Fabio", role: "sendet" },
          { ref: right, id: ids.to, name: "Franz", role: "empfängt" },
        ].map((p, i) => (
          <section key={p.id} className="flex min-h-0 flex-col items-center justify-start pt-3">
            <h2 className="mb-2 flex items-center gap-2 text-[20px] font-semibold">
              {p.name} <span className="text-[16px] font-normal text-muted">{p.role}</span>
              {i === 1 && scene >= 0 && (
                <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-[13px] font-semibold text-accent">
                  {auto && cur?.situation !== "default" ? "● Autopilot" : "Autopilot pausiert"}
                </span>
              )}
            </h2>
            <div style={{ width: PHONE.w * scale, height: PHONE.h * scale }} className="relative">
              <iframe
                ref={p.ref}
                src={src(p.id)}
                title={`Messenger ${p.name}`}
                allow="autoplay; microphone; camera"
                style={{ width: PHONE.w, height: PHONE.h, transform: `scale(${scale})`, transformOrigin: "0 0" }}
                className="absolute left-0 top-0 overflow-hidden rounded-[36px] ring-[6px] ring-[#111] bg-bg shadow-card"
              />
            </div>
          </section>
        ))}
      </div>

      {log.length > 0 && (
        <p aria-live="polite" className="pointer-events-none fixed bottom-3 right-4 rounded-full bg-surface-2 px-3 py-1 text-[12px] text-muted">
          {log[log.length - 1].text}
        </p>
      )}
    </main>
  );
}

export default DemoRegie;
