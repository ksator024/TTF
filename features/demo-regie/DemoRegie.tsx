"use client";
// demo-regie · Beamer-Seite /demo: Fabio (Empfänger, Hauptperson) groß links, Franz (Absender) klein rechts,
// beide als echter Messenger im Rahmen. Franz läuft im Autopilot: tippt pro Szene die vorbereitete Nachricht
// sichtbar ein und sendet (Sprachmemos in Franz' Stimme). Fabio spricht nie, er reagiert nur (Ja tippen, 👍).
// Ist die Szene fertig, schaltet die Seite Fabio in die nächste Situation.
import { useCallback, useEffect, useRef, useState } from "react";
import type { Profile } from "@/core/contract";
import { getProfile, onIntent, onReply, setSituation, updateProfile, upsertProfiles } from "@/core/data";
import { MIcon } from "@/features/messenger/icons";
import { DEMO_VOICE } from "@/features/messenger/seed";
import { clearChat } from "./clear";
import { DEFAULT_SCRIPT, FABIO_LINES, SCENES, SLIDE_SRC, type Scene } from "./script";

const SEND_AFTER = 6500; // Banner bei Fabio erst lesen lassen
const FAKE_PER_KEY = 3; // Fabio: Zeichen pro Tastendruck
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const ANSWER_DELAY = 3000;
const NEXT_DELAY = 3000;
const PHONE = { w: 390, h: 844 };
const SMALL = 0.8; // Franz im Verhältnis zu Fabio (per ?franz=0.6 … 1 änderbar)

type Ids = { from: string; to: string; voice: string | null; small: number; slide: string };

function params(): Ids {
  const q = new URLSearchParams(window.location.search);
  return { from: q.get("von") || "m-franz", to: q.get("an") || "m-fabio", voice: q.get("stimme"), small: Math.min(1, Math.max(0.4, Number(q.get("franz")) || SMALL)), slide: q.get("slide") || SLIDE_SRC };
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
  const [ids, setIds] = useState<Ids | null>(null);
  const [scene, setScene] = useState(-1); // -1 = vor dem Start
  const [auto, setAuto] = useState(true); // Franz tippt + Szenen schalten selbst
  const [autoYes, setAutoYes] = useState(false); // nur zum Proben: Fabio antwortet selbst
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [slide, setSlide] = useState(false);
  const [slideOk, setSlideOk] = useState(true);
  const [scale, setScale] = useState(1);
  const main = useRef<HTMLIFrameElement>(null); // Fabio
  const side = useRef<HTMLIFrameElement>(null); // Franz
  const sceneRef = useRef(scene);
  const autoRef = useRef(auto);
  const autoYesRef = useRef(autoYes);
  const run = useRef(0); // bricht laufendes Tippen ab, wenn die Szene wechselt
  const handled = useRef(new Set<string>());

  useEffect(() => {
    sceneRef.current = scene;
    autoRef.current = auto;
    autoYesRef.current = autoYes;
  }, [scene, auto, autoYes]);

  useEffect(() => {
    const t = setTimeout(() => setIds(params()), 0);
    return () => clearTimeout(t);
  }, []);

  // Fabio so groß wie möglich, Franz kleiner daneben.
  const small = ids?.small ?? SMALL;
  useEffect(() => {
    const fit = () =>
      setScale(Math.max(0.5, Math.min((window.innerHeight - 165) / PHONE.h, (window.innerWidth - 120) / (PHONE.w * (1 + small)))));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [small]);

  /* ---------- Franz tippt wie ein Mensch und sendet ---------- */
  const franzSends = useCallback(async (i: number) => {
    const text = DEFAULT_SCRIPT[i];
    if (!text) return;
    const my = ++run.current;
    await sleep(SEND_AFTER + rnd(1500, 3500));
    const doc = side.current?.contentDocument;
    const input = doc?.querySelector<HTMLInputElement>('input[placeholder="Nachricht"]');
    if (!input || my !== run.current || !autoRef.current) return;
    setStatus("Franz tippt …");
    const typoAt = Math.floor(rnd(8, Math.min(30, text.length - 1))); // ein Tippfehler, gleich korrigiert
    const pauseAt = Math.floor(rnd(text.length * 0.4, text.length * 0.7)); // kurz überlegen
    for (let n = 1; n <= text.length; n++) {
      if (my !== run.current) return;
      if (n === typoAt) {
        setInputValue(input, text.slice(0, n - 1) + "q");
        await sleep(rnd(180, 320));
        setInputValue(input, text.slice(0, n - 1));
        await sleep(rnd(120, 220));
      }
      setInputValue(input, text.slice(0, n));
      const c = text[n - 1];
      let ms = rnd(45, 130);
      if (c === " ") ms += rnd(20, 90);
      if (/[.,!?:]/.test(c)) ms += rnd(250, 600);
      if (n === pauseAt) ms += rnd(700, 1300);
      await sleep(ms);
    }
    await sleep(rnd(600, 1200));
    if (my !== run.current) return;
    const send = await waitFor(() => doc?.querySelector<HTMLButtonElement>('button[aria-label="Senden"]'), 2000);
    send?.click();
    setStatus("Franz hat gesendet");
  }, []);

  /* ---------- Fabio tippt „live“: jeder Tastendruck schreibt den nächsten vorbereiteten Text ---------- */
  const fabioLine = useRef(0);
  const fabioTyped = useRef(0);
  useEffect(() => {
    const frame = main.current;
    if (!frame || !ids) return;
    let win: Window | null = null;
    const onKey = (e: KeyboardEvent) => {
      const input = e.target as HTMLInputElement | null;
      if (!input || input.tagName !== "INPUT" || input.placeholder !== "Nachricht") return;
      const s = SCENES[sceneRef.current];
      const text = FABIO_LINES[fabioLine.current];
      // Ohne vorbereiteten Text tippt die Tastatur ganz normal.
      if (!text || !s || e.metaKey || e.ctrlKey || e.altKey) return;
      if (input.value.length < fabioTyped.current) fabioTyped.current = 0; // Feld wurde geleert
      if (e.key === "Enter") {
        if (fabioTyped.current < text.length) {
          e.preventDefault();
          fabioTyped.current = text.length;
          setInputValue(input, text);
          return;
        }
        fabioLine.current++; // gesendet → nächste Zeile
        fabioTyped.current = 0;
        return;
      }
      if (e.key === "Backspace") {
        e.preventDefault();
        fabioTyped.current = Math.max(0, fabioTyped.current - FAKE_PER_KEY);
        setInputValue(input, text.slice(0, fabioTyped.current));
        return;
      }
      if (e.key.length !== 1) return;
      e.preventDefault();
      fabioTyped.current = Math.min(text.length, fabioTyped.current + FAKE_PER_KEY);
      setInputValue(input, text.slice(0, fabioTyped.current));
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
  }, [ids]);

  /* ---------- Schluss-Slide auf Knopfdruck (auch Presenter: PageDown/PageUp, B) ---------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "PageDown" && sceneRef.current >= SCENES.length - 1) setSlide(true);
      else if (e.key === "PageUp" || e.key === "Escape") setSlide(false);
    };
    const wins = [window, main.current?.contentWindow, side.current?.contentWindow].filter((w): w is Window => !!w);
    wins.forEach((w) => w.addEventListener("keydown", onKey));
    return () => wins.forEach((w) => w.removeEventListener("keydown", onKey));
  }, [ids, scene]);

  /* ---------- Szene setzen ---------- */
  const goto = useCallback(
    async (i: number) => {
      if (!ids) return;
      const s: Scene | undefined = SCENES[i];
      if (!s) return;
      run.current++;
      setScene(i);
      sceneRef.current = i;
      try {
        await setSituation(ids.to, s.situation);
        setStatus(`Fabio → ${s.label}`);
      } catch (e) {
        setStatus(`Umschalten fehlgeschlagen: ${(e as Error).message}`);
        return;
      }
      if (autoRef.current) void franzSends(i);
    },
    [ids, franzSends],
  );

  const nextAfter = useCallback(
    (s: Scene) =>
      setTimeout(() => {
        const i = sceneRef.current + 1;
        if (autoRef.current && SCENES[sceneRef.current] === s && i < SCENES.length) void goto(i);
      }, NEXT_DELAY),
    [goto],
  );

  /* ---------- Vorbereiten (beim Laden): Profile, Rollen, Stimme, Chat leeren ---------- */
  const [ready, setReady] = useState(false);
  const [opened, setOpened] = useState(0);
  useEffect(() => {
    if (!ids) return;
    let alive = true;
    (async () => {
      try {
        const [a, b] = await Promise.all([getProfile(ids.from), getProfile(ids.to)]);
        const missing: Profile[] = [];
        if (!a) missing.push({ id: ids.from, name: "Franz", language: "en", needs: ["text", "audio"], verbosity: "short", situation: "default", voiceId: ids.voice ?? DEMO_VOICE });
        if (!b) missing.push({ id: ids.to, name: "Fabio", language: "de", needs: ["text"], verbosity: "short", situation: "default" });
        if (missing.length) await upsertProfiles(missing);
        // Rollen und Franz' Stimme immer setzen (frühere Stände haben die Profile andersherum angelegt).
        await Promise.all([
          updateProfile(ids.from, { language: "en", needs: ["text", "audio"], voiceId: ids.voice ?? DEMO_VOICE, situation: "default" }),
          updateProfile(ids.to, { language: "de", needs: ["text"], situation: "default" }),
        ]);
        const n = await clearChat(ids.from, ids.to);
        if (alive) setStatus(n ? `Alter Chat geleert (${n} Nachrichten)` : "Chat ist leer");
      } catch (e) {
        if (alive) setStatus(`Vorbereiten fehlgeschlagen: ${(e as Error).message}`);
      } finally {
        if (alive) setReady(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, [ids]);

  /** Rahmen geladen → direkt den Chat mit dem Gegenüber öffnen. */
  const onFrameLoad = async (frame: HTMLIFrameElement | null, otherName: string) => {
    const ok = await openChat(frame, otherName);
    if (ok) setOpened((n) => n + 1);
    else setStatus("Chat nicht automatisch geöffnet – bitte von Hand antippen.");
  };

  /* ---------- Start ---------- */
  const start = async () => {
    if (!ids) return;
    setBusy(true);
    // Ton in Fabios Rahmen freigeben: der Messenger hört auf den ersten Klick.
    try {
      main.current?.contentWindow?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    } catch {
      /* egal */
    }
    await goto(0);
    setBusy(false);
  };

  /* ---------- Szene fertig? ---------- */
  useEffect(() => {
    if (!ids) return;
    const doc = () => main.current?.contentDocument ?? null;

    const onNew = async () => {
      const s = SCENES[sceneRef.current];
      if (!s) return;
      if (s.situation === "driving") {
        // Memo muss bei Fabio laufen und fertig sein.
        const started = await waitFor(() => doc()?.querySelector('button[aria-label="Anhalten"]'), 8000);
        if (!started) {
          [...(doc()?.querySelectorAll<HTMLButtonElement>('button[aria-label^="Sprachnachricht von"]') ?? [])].pop()?.click();
          setStatus("Sprachmemo gestartet");
          await waitFor(() => doc()?.querySelector('button[aria-label="Anhalten"]'), 6000);
        }
        await waitFor(() => !doc()?.querySelector('button[aria-label="Anhalten"]'), 25000, 300);
        setStatus("Memo fertig");
        nextAfter(s);
        return;
      }
      if (!s.waitForReply) return;
      if (!autoYesRef.current) {
        setStatus("Wartet auf Fabios Antwort");
        return;
      }
      // Nur zum Proben: Ja-Knopf der neuesten Nachricht selbst tippen.
      const yes = await waitFor(() => {
        const btns = [...(doc()?.querySelectorAll<HTMLButtonElement>("main button") ?? [])].filter(
          (b) => /^(👍\s*)?Ja\b/.test(b.textContent?.trim() ?? "") && !b.closest("footer") && !b.closest("header"),
        );
        return btns[btns.length - 1];
      }, 20000);
      if (!yes) return;
      await sleep(ANSWER_DELAY);
      if (autoYesRef.current) yes.click();
    };

    const offIntent = onIntent((i) => {
      if (i.senderId !== ids.from || !i.recipientIds.includes(ids.to) || handled.current.has(i.id)) return;
      if (Date.now() - new Date(i.createdAt).getTime() > 60_000) return;
      handled.current.add(i.id);
      void onNew();
    });
    const offReply = onReply((r) => {
      if (r.fromId !== ids.to || handled.current.has(r.id)) return;
      handled.current.add(r.id);
      const s = SCENES[sceneRef.current];
      if (!s?.waitForReply) return;
      setStatus("Antwort da");
      setTimeout(() => nextAfter(s), 1000);
    });
    return () => {
      offIntent();
      offReply();
    };
  }, [ids, nextAfter]);

  if (!ids) return null;
  const src = (id: string) => `/app?als=${encodeURIComponent(id)}`;
  const phones = [
    { ref: main, id: ids.to, name: "Fabio", other: "Franz", role: "empfängt", k: 1 },
    { ref: side, id: ids.from, name: "Franz", other: "Fabio", role: "sendet", k: small },
  ];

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
                  {i + 1}
                </span>
                {s.label}
              </button>
            </li>
          ))}
          <li>
            <button
              type="button"
              onClick={() => setSlide((v) => !v)}
              aria-pressed={slide}
              className={"flex h-12 items-center gap-2.5 rounded-full px-5 text-[19px] font-semibold " + (slide ? "bg-brand-green text-white" : "bg-surface-2 text-muted")}
            >
              {!slide && <MIcon name="play" />}
              {slide ? "Slide aus" : "Slide"}
            </button>
          </li>
        </ol>
        <span className="ml-auto flex items-center gap-2 text-[14px]">
          {scene < 0 ? (
            <button type="button" onClick={start} disabled={busy || !ready} className="inline-flex h-11 items-center gap-2 rounded-full bg-accent px-5 font-semibold text-on-accent disabled:opacity-60">
              {ready && !busy && <MIcon name="play" size={18} />}
              {!ready ? "Bereitet vor …" : busy ? "Startet …" : opened < 2 ? "Demo starten (Chats öffnen …)" : "Demo starten"}
            </button>
          ) : (
            <>
              <button type="button" onClick={() => setAuto((a) => !a)} aria-pressed={auto} className="h-11 rounded-full border border-line bg-surface px-4 font-medium">
                {auto ? "Autopilot an" : "Autopilot aus"}
              </button>
              <button type="button" onClick={() => setAutoYes((a) => !a)} aria-pressed={autoYes} className="h-11 rounded-full border border-line bg-surface px-4 font-medium text-muted">
                {autoYes ? "Probe: Fabio antwortet selbst" : "Fabio antwortet von Hand"}
              </button>
            </>
          )}
        </span>
      </header>

      <div className="flex min-h-0 flex-1 items-start justify-center gap-[60px] pt-3">
        {phones.map((p) => (
          <section key={p.id} className="flex flex-col items-center">
            <h2 className={"mb-2 flex items-center gap-2 font-semibold " + (p.k === 1 ? "text-[24px]" : "text-[20px]")}>
              {p.name} <span className="font-normal text-muted">{p.role}</span>
              {p.k !== 1 && scene >= 0 && (
                <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-[12px] font-semibold text-accent">{auto ? "● Autopilot" : "Autopilot aus"}</span>
              )}
            </h2>
            <div style={{ width: PHONE.w * scale * p.k, height: PHONE.h * scale * p.k }} className="relative">
              {ready && (
              <iframe
                ref={p.ref}
                src={src(p.id)}
                onLoad={(e) => void onFrameLoad(e.currentTarget, p.other)}
                title={`Messenger ${p.name}`}
                allow="autoplay; microphone; camera"
                style={{ width: PHONE.w, height: PHONE.h, transform: `scale(${scale * p.k})`, transformOrigin: "0 0" }}
                className="absolute left-0 top-0 overflow-hidden rounded-[36px] bg-bg shadow-card ring-[6px] ring-[#111]"
              />
              )}
            </div>
          </section>
        ))}
      </div>

      {slide && (
        <button
          type="button"
          onClick={() => setSlide(false)}
          aria-label="Slide schließen"
          className="fixed inset-0 z-50 flex items-center justify-center bg-brand-green"
        >
          {slideOk ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={ids.slide} alt="Schluss-Slide" onError={() => setSlideOk(false)} className="h-full w-full object-contain" />
          ) : (
            <span className="text-center text-white">
              <span className="block font-brand text-[88px] font-bold leading-none tracking-[-.02em]">
                meant<span className="text-brand-dot">.</span>
              </span>
              <span className="mt-6 block text-[34px] text-brand-dot">1 Absender · 3 Situationen · 3 Medien · 0 Einstellungen</span>
            </span>
          )}
        </button>
      )}

      {status && (
        <p aria-live="polite" className="pointer-events-none fixed bottom-3 right-4 rounded-full bg-surface-2 px-3 py-1 text-[12px] text-muted">
          {status}
        </p>
      )}
    </main>
  );
}

export default DemoRegie;
