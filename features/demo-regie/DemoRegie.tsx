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
import { QR_PATH, QR_SIZE, QR_URL } from "./qr";
import p1 from "./pitch/1.png";
import p2 from "./pitch/2.png";
import p3 from "./pitch/3.png";
import p4 from "./pitch/4.png";
import p5 from "./pitch/5.png";

/** Pitch-Slides vor der Demo (aus meant-pitch.pptx exportiert). Die Titel-Slide (5) kommt zuerst. */
const PITCH = [p5, p1, p2, p3, p4].map((p) => p.src);
import { DEFAULT_SCRIPT, FABIO_LINES, SCENES, SLIDE_SRC, type Scene } from "./script";

const SEND_AFTER = 4300; // Banner bei Fabio erst lesen lassen
const FAKE_PER_KEY = 3; // Fabio: Zeichen pro Tastendruck
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const ANSWER_DELAY = 2000;
const NEXT_DELAY = 2000;
// Kürzeres Display für die Projektion: größere Schrift bei gleicher Chat-Breite.
const PHONE = { w: 390, h: 660 };
const PHONE_GAP = 48;
const SMALL = 0.95; // Franz im Verhältnis zu Fabio (per ?franz=0.4 … 1 änderbar)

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

/*
 * Messenger-Elemente, sprachunabhängig (Deutsch oder Englisch): Eingabe und Senden über die Struktur,
 * Knöpfe mit Beschriftung über Muster für beide Sprachen.
 */
const CHAT_INPUT = 'footer input[enterkeyhint="send"]';
const SEND_BTN = 'footer form button[type="submit"]';
const NEW_CHAT = /^(neuer chat|new chat|new message|neue nachricht)$/i;
const START = /^(starten|start|start chat|open|öffnen)$/i;
const PAUSE = /^(anhalten|pause|stop)$/i;
const PLAY_VOICE = /^(sprachnachricht von|voice message from|play voice message)/i;

function buttonByLabel(doc: Document | null | undefined, re: RegExp, scope = "button"): HTMLButtonElement | undefined {
  return [...(doc?.querySelectorAll<HTMLButtonElement>(scope) ?? [])].filter((b) => re.test(b.getAttribute("aria-label")?.trim() ?? "")).pop();
}

/** Im Messenger-Rahmen den 1:1-Chat mit `name` öffnen (wie ein Tipp: Neuer Chat → Name → Starten). */
async function openChat(frame: HTMLIFrameElement | null, name: string): Promise<boolean> {
  const doc = () => frame?.contentDocument ?? null;
  const plus = await waitFor(() => buttonByLabel(doc(), NEW_CHAT));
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
  const start = [...(doc()?.querySelectorAll<HTMLButtonElement>('[role="dialog"] button') ?? [])].find((b) => START.test(b.textContent?.trim() ?? ""));
  start?.click();
  return !!(await waitFor(() => doc()?.querySelector(CHAT_INPUT), 4000));
}

export function DemoRegie() {
  const [ids, setIds] = useState<Ids | null>(null);
  const [scene, setScene] = useState(-1); // -1 = vor dem Start
  const [auto, setAuto] = useState(true); // Franz tippt + Szenen schalten selbst
  const [autoYes, setAutoYes] = useState(false); // nur zum Proben: Fabio antwortet selbst
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  /** 0 = aus, 1 = Schluss-Slide, 2 = QR-Code. */
  const [slide, setSlide] = useState(0);
  /** Pitch vor der Demo: Index der gezeigten Slide, -1 = ausgeblendet. Startet mit der ersten. */
  const [pitch, setPitch] = useState(0);
  const pitchRef = useRef(0);
  useEffect(() => {
    pitchRef.current = pitch;
  }, [pitch]);
  const [slideOk, setSlideOk] = useState(true);
  const [scale, setScale] = useState(1);
  const stage = useRef<HTMLDivElement>(null);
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

  // Nur die freie Fläche unter der Regie messen, auch wenn die Kopfzeile umbricht.
  const small = ids?.small ?? SMALL;
  useEffect(() => {
    if (!stage.current) return;
    const observer = new ResizeObserver(([{ contentRect: { width, height } }]) => {
      const byWidth = (width - PHONE_GAP) / (PHONE.w * (1 + small));
      setScale(Math.max(0, Math.min(height / PHONE.h, byWidth)));
    });
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, [ids, small]);

  /* ---------- Franz fügt die Nachricht ein und sendet ---------- */
  const franzSends = useCallback(async (i: number) => {
    const text = DEFAULT_SCRIPT[i];
    if (!text) return;
    const my = ++run.current;
    await sleep(SEND_AFTER + rnd(1000, 2300));
    const doc = side.current?.contentDocument;
    const input = doc?.querySelector<HTMLInputElement>(CHAT_INPUT);
    if (!input || my !== run.current || !autoRef.current) return;
    // Text auf einmal einfügen (wie aus der Zwischenablage), kurz stehen lassen, dann senden.
    setInputValue(input, text);
    await sleep(rnd(400, 800));
    if (my !== run.current) return;
    const send = await waitFor(() => doc?.querySelector<HTMLButtonElement>(SEND_BTN), 2000);
    send?.click();
    setStatus("Franz sent");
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
      if (!input || input.tagName !== "INPUT" || !input.matches(CHAT_INPUT)) return;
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
      const next = e.key === "PageDown" || e.key === "ArrowRight" || e.key === "ArrowDown";
      const back = e.key === "PageUp" || e.key === "ArrowLeft" || e.key === "ArrowUp";
      // Pitch vor der Demo: vor/zurück durch die Slides, nach der letzten geht es zur Demo.
      if (pitchRef.current >= 0) {
        if (next) setPitch((v) => (v + 1 >= PITCH.length ? -1 : v + 1));
        else if (back) setPitch((v) => Math.max(0, v - 1));
        else if (e.key === "Escape") setPitch(-1);
        if (next || back) e.preventDefault();
        return;
      }
      if (back && sceneRef.current < 0 && slide === 0) {
        setPitch(PITCH.length - 1);
        return;
      }
      if (e.key === "Escape") setSlide(0);
      // Vor: nach der letzten Szene Slide, dann QR. Zurück: QR → Slide → aus.
      else if (next) setSlide((v) => (v === 0 ? (sceneRef.current >= SCENES.length - 1 ? 1 : 0) : 2));
      else if (back) setSlide((v) => Math.max(0, v - 1));
    };
    const wins = [window, main.current?.contentWindow, side.current?.contentWindow].filter((w): w is Window => !!w);
    wins.forEach((w) => w.addEventListener("keydown", onKey));
    return () => wins.forEach((w) => w.removeEventListener("keydown", onKey));
  }, [ids, scene, slide]);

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
        setStatus(`Switching failed: ${(e as Error).message}`);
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
        if (!a) missing.push({ id: ids.from, name: "Franz", language: "de", needs: ["text", "audio"], verbosity: "short", situation: "default", voiceId: ids.voice ?? DEMO_VOICE });
        if (!b) missing.push({ id: ids.to, name: "Fabio", language: "en", needs: ["text"], verbosity: "short", situation: "default" });
        if (missing.length) await upsertProfiles(missing);
        // Rollen und Franz' Stimme immer setzen (frühere Stände haben die Profile andersherum angelegt).
        await Promise.all([
          updateProfile(ids.from, { language: "de", needs: ["text", "audio"], voiceId: ids.voice ?? DEMO_VOICE, situation: "default" }),
          updateProfile(ids.to, { language: "en", needs: ["text"], situation: "default" }),
        ]);
        const n = await clearChat(ids.from, ids.to);
        if (alive) setStatus(n ? `Old chat cleared (${n} messages)` : "Chat is empty");
      } catch (e) {
        if (alive) setStatus(`Preparation failed: ${(e as Error).message}`);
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
    else setStatus("Chat did not open automatically – please tap it by hand.");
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
        const started = await waitFor(() => buttonByLabel(doc(), PAUSE), 30000);
        if (!started) {
          buttonByLabel(doc(), PLAY_VOICE)?.click();
          setStatus("Voice memo playing");
          await waitFor(() => buttonByLabel(doc(), PAUSE), 30000);
        }
        await waitFor(() => !buttonByLabel(doc(), PAUSE), 120000, 300);
        setStatus("Memo done");
        nextAfter(s);
        return;
      }
      if (!s.waitForReply) return;
      if (!autoYesRef.current) {
        setStatus("Waiting for Fabio's reply");
        return;
      }
      // Nur zum Proben: Ja-Knopf der neuesten Nachricht selbst tippen.
      const yes = await waitFor(() => {
        const btns = [...(doc()?.querySelectorAll<HTMLButtonElement>("main button") ?? [])].filter(
          (b) => /^(👍\s*)?(Ja|Yes)\b/.test(b.textContent?.trim() ?? "") && !b.closest("footer") && !b.closest("header"),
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
      setStatus("Reply received");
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
    { ref: main, id: ids.to, name: "Fabio", other: "Franz", role: "receives", k: 1 },
    { ref: side, id: ids.from, name: "Franz", other: "Fabio", role: "sends", k: small },
  ];

  return (
    <main className="flex h-dvh flex-col overflow-hidden bg-bg text-ink">
      <header className="flex min-h-16 flex-none flex-wrap items-center gap-x-3 gap-y-1 border-b border-line bg-surface px-4 py-1 xl:gap-x-4">
        <span className="font-brand text-[28px] font-bold tracking-[-.02em] xl:text-[34px]">
          meant<span className="text-accent">.</span>
        </span>
        <ol className="flex flex-wrap gap-2 text-base xl:ml-6 xl:text-[19px]" aria-label="Scenes">
          {SCENES.map((s, i) => (
            <li key={s.situation}>
              <button
                type="button"
                onClick={() => void goto(i)}
                aria-current={i === scene ? "step" : undefined}
                className={
                  "flex h-12 items-center gap-1.5 rounded-full pl-1.5 pr-3 font-semibold transition-colors duration-[var(--dur-base)] xl:gap-2.5 xl:pr-5 " +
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
              onClick={() => setSlide((v) => (v ? 0 : 1))}
              aria-pressed={slide > 0}
              className={"flex h-12 items-center gap-1.5 rounded-full px-3 font-semibold xl:gap-2.5 xl:px-5 " + (slide ? "bg-brand-green text-white" : "bg-surface-2 text-muted")}
            >
              {!slide && <MIcon name="play" />}
              {slide ? "Slide off" : "Slide"}
            </button>
          </li>
        </ol>
        <span className="ml-auto flex items-center gap-2 text-[14px]">
          {scene < 0 ? (
            <button type="button" onClick={start} disabled={busy || !ready} className="inline-flex h-11 items-center gap-2 rounded-full bg-accent px-5 font-semibold text-on-accent disabled:opacity-60">
              {ready && !busy && <MIcon name="play" size={18} />}
              {!ready ? "Preparing …" : busy ? "Starting …" : opened < 2 ? "Start demo (opening chats …)" : "Start demo"}
            </button>
          ) : (
            <>
              <button type="button" onClick={() => setAuto((a) => !a)} aria-pressed={auto} className="h-11 rounded-full border border-line bg-surface px-4 font-medium">
                {auto ? "Autopilot on" : "Autopilot off"}
              </button>
              <button type="button" onClick={() => setAutoYes((a) => !a)} aria-pressed={autoYes} className="h-11 rounded-full border border-line bg-surface px-4 font-medium text-muted">
                {autoYes ? "Rehearsal: Fabio replies himself" : "Fabio replies by hand"}
              </button>
            </>
          )}
        </span>
      </header>

      <div ref={stage} className="flex min-h-0 flex-1 items-start justify-center px-4 pb-4 pt-12 2xl:pb-6 2xl:pt-14" style={{ gap: PHONE_GAP }}>
        {phones.map((p) => (
          <section key={p.id} className="relative flex flex-none flex-col items-center">
            <h2 className={"absolute bottom-full mb-3 flex items-center gap-2 whitespace-nowrap font-semibold leading-tight 2xl:mb-5 " + (p.k === 1 ? "text-[24px]" : "text-[20px]")}>
              {p.name} <span className="font-normal text-muted">{p.role}</span>
              {p.k !== 1 && scene >= 0 && (
                <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-[12px] font-semibold text-accent">{auto ? "● Autopilot" : "Autopilot off"}</span>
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

      {pitch >= 0 && (
        <button
          type="button"
          onClick={() => setPitch((v) => (v + 1 >= PITCH.length ? -1 : v + 1))}
          aria-label={`Pitch slide ${pitch + 1} of ${PITCH.length}, next`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={PITCH[pitch]} alt={`Pitch slide ${pitch + 1}`} className="h-full w-full object-contain" />
          {PITCH.map((src) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={src} src={src} alt="" aria-hidden="true" className="hidden" />
          ))}
        </button>
      )}

      {slide > 0 && (
        <button
          type="button"
          onClick={() => setSlide((v) => (v === 1 ? 2 : 0))}
          aria-label={slide === 1 ? "Next: QR code" : "Close slide"}
          className="fixed inset-0 z-50 flex items-center justify-center bg-brand-green"
        >
          {slide === 2 ? (
            <span className="flex flex-col items-center text-white">
              <span className="rounded-[28px] bg-white p-8">
                <svg viewBox={`-2 -2 ${QR_SIZE + 4} ${QR_SIZE + 4}`} className="h-[min(56vh,56vw)] w-[min(56vh,56vw)]" shapeRendering="crispEdges" role="img" aria-label={`QR code: ${QR_URL}`}>
                  <path d={QR_PATH} fill="#000" />
                </svg>
              </span>
              <span className="mt-8 block font-brand text-[44px] font-bold leading-none">
                Try it yourself<span className="text-brand-dot">.</span>
              </span>
              <span className="mt-3 block text-[26px] text-brand-dot">{QR_URL.replace("https://", "")}</span>
            </span>
          ) : slideOk ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={ids.slide} alt="Closing slide" onError={() => setSlideOk(false)} className="h-full w-full object-contain" />
          ) : (
            <span className="text-center text-white">
              <span className="block font-brand text-[88px] font-bold leading-none tracking-[-.02em]">
                meant<span className="text-brand-dot">.</span>
              </span>
              <span className="mt-6 block text-[34px] text-brand-dot">1 sender · 3 situations · 3 media · 0 settings</span>
            </span>
          )}
          {slide === 1 && (
            <span className="absolute bottom-6 right-6 rounded-[14px] bg-white p-3 shadow-card">
              <svg viewBox={`-1 -1 ${QR_SIZE + 2} ${QR_SIZE + 2}`} className="h-[min(16vh,16vw)] w-[min(16vh,16vw)]" shapeRendering="crispEdges" role="img" aria-label={`QR code: ${QR_URL}`}>
                <path d={QR_PATH} fill="#000" />
              </svg>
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
