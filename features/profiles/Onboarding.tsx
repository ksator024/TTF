"use client";
// profiles · Onboarding: Anmelden oder Profil anlegen in 4 Schritten
// (Barrieren → Sprache → Medium-Quiz → Stimmenprofil). Design: #61, Startseite via HomePanel (#95).
import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { LanguageCode, Profile, Situation } from "@/core/contract";
import { createProfile, getProfile } from "@/core/data";
import {
  BARRIERS,
  LANGUAGES,
  MEDIUM_CHOICES,
  QUIZ,
  blockedChoices,
  deviceLanguage,
  toProfile,
  wantsVoiceStep,
  withoutContextFields,
  type Answers,
  type MediumChoice,
  type QuizIcon,
} from "./lib/onboarding";
import { getMe, idFromInput, profileUrl, savePrefs, setMe } from "./lib/session";
import { VoiceStep } from "./VoiceStep";
import { CopyLink } from "./CopyLink";

type Step = "start" | "barriers" | "language" | "quiz" | "voice" | "done";

const btn = "rounded-full border border-line px-4 py-2 disabled:opacity-40";
const primary = "rounded-full bg-accent px-5 py-2 font-medium text-on-accent disabled:opacity-40";
const choice = (on: boolean) =>
  `rounded-2xl border px-4 py-3 text-left ${on ? "border-accent bg-accent-soft" : "border-line"}`;

export function Onboarding({ onDone }: { onDone?: (p: Profile) => void }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("start");
  const [me, setMeState] = useState<Profile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<Profile | null>(null);
  const [a, setA] = useState<Answers>({
    name: "",
    barriers: [],
    language: "de",
    languageByContext: { work: "de", private: "de" },
    keepUnderstood: true,
    quiz: {},
  });
  const set = (patch: Partial<Answers>) => setA((cur) => ({ ...cur, ...patch }));

  useEffect(() => {
    const id = getMe();
    if (id) getProfile(id).then(setMeState).catch(() => setMeState(null));
  }, []);

  const go = (p: Profile) => {
    setMe(p.id);
    if (onDone) onDone(p);
    else router.push(`/app?als=${encodeURIComponent(p.id)}`);
  };

  async function finish(voiceId?: string) {
    setBusy(true);
    setError(null);
    try {
      const answers = { ...a, voiceId };
      const full = toProfile(answers);
      // Ohne Migration 0002 kennt Supabase die Kontext-Spalten nicht → ohne sie speichern,
      // die Angaben bleiben dann nur lokal (savePrefs).
      const p = await createProfile(full).catch(() => createProfile(withoutContextFields(full)));
      savePrefs(p.id, {
        barriers: answers.barriers,
        languageByContext: answers.languageByContext,
        keepUnderstood: answers.keepUnderstood,
        quiz: answers.quiz,
      });
      setMe(p.id);
      setCreated(p);
      setStep("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Profil konnte nicht gespeichert werden.");
    } finally {
      setBusy(false);
    }
  }

  const voiceNext = wantsVoiceStep(a.barriers);
  const steps: Step[] = ["barriers", "language", "quiz", ...(voiceNext ? (["voice"] as Step[]) : [])];
  const pos = steps.indexOf(step);

  return (
    <div className="flex flex-col gap-5">
      {pos >= 0 && (
        <p className="text-sm text-muted">
          Schritt {pos + 1} von {steps.length}
        </p>
      )}

      {step === "start" && <Start me={me} onContinue={go} onNew={(name) => {
            const lang = deviceLanguage();
            set({ name, language: lang, languageByContext: { work: lang, private: lang } });
            setStep("barriers");
          }} />}

      {step === "barriers" && (
        <section className="flex flex-col gap-4">
          <h2 className="text-2xl font-semibold">Gibt es Barrieren in deiner Kommunikation?</h2>
          <p className="text-muted">Damit sich die App ab jetzt an dich anpasst. Mehrfachauswahl möglich.</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {BARRIERS.map((b) => {
              const on = a.barriers.includes(b.id);
              return (
                <button
                  key={b.id}
                  type="button"
                  aria-pressed={on}
                  className={choice(on)}
                  onClick={() => set({ barriers: toggle(a.barriers, b.id) })}
                >
                  <span className="block font-medium">{b.label}</span>
                  <span className="text-sm text-muted">{b.hint}</span>
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={btn} onClick={() => (set({ barriers: [] }), setStep("language"))}>
              Keine Einschränkungen
            </button>
            <button type="button" className={primary} disabled={!a.barriers.length} onClick={() => setStep("language")}>
              Weiter
            </button>
          </div>
        </section>
      )}

      {step === "language" && (
        <section className="flex flex-col gap-4">
          <h2 className="text-2xl font-semibold">In welcher Sprache sollen Nachrichten ankommen?</h2>
          <LangSelect label="Meine Hauptsprache" value={a.language} onChange={(language) => set({ language })} />
          <LangSelect
            label="Bei der Arbeit (inkl. Meetings)"
            value={a.languageByContext.work}
            onChange={(work) => set({ languageByContext: { ...a.languageByContext, work } })}
          />
          <LangSelect
            label="Privat"
            value={a.languageByContext.private}
            onChange={(p) => set({ languageByContext: { ...a.languageByContext, private: p } })}
          />
          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={a.keepUnderstood}
              onChange={(e) => set({ keepUnderstood: e.target.checked })}
              className="size-5"
            />
            <span>Nachrichten in einer meiner Sprachen bleiben im Original (z. B. Deutsch bleibt Deutsch)</span>
          </label>
          <Nav back={() => setStep("barriers")} next={() => setStep("quiz")} />
        </section>
      )}

      {step === "quiz" && (
        <Quiz
          answers={a.quiz}
          blocked={blockedChoices(a.barriers)}
          onChange={(quiz) => set({ quiz })}
          back={() => setStep("language")}
          next={() => (voiceNext ? setStep("voice") : finish())}
          busy={busy}
        />
      )}

      {step === "voice" && (
        <VoiceStep
          name={a.name}
          language={a.language}
          busy={busy}
          back={() => setStep("quiz")}
          onDone={(voiceId) => finish(voiceId)}
        />
      )}

      {step === "done" && created && (
        <section className="flex flex-col gap-4">
          <h2 className="text-2xl font-semibold">Fertig, {created.name}!</h2>
          <p className="text-muted">
            Dein Profil ist gespeichert und dieses Gerät ist angemeldet. Mit deinem Link meldest du dich auf
            jedem anderen Gerät an.
          </p>
          <CopyLink url={profileUrl(created.id)} />
          <div>
            <button type="button" className={primary} onClick={() => go(created)}>
              Los geht&apos;s
            </button>
          </div>
        </section>
      )}

      {error && <p className="text-urgent">{error}</p>}
    </div>
  );
}

function Start({
  me,
  onContinue,
  onNew,
}: {
  me: Profile | null;
  onContinue: (p: Profile) => void;
  onNew: (name: string) => void;
}) {
  const [name, setName] = useState("");
  const [link, setLink] = useState("");
  const [err, setErr] = useState<string | null>(null);

  async function login() {
    setErr(null);
    const id = idFromInput(link);
    if (!id) return;
    const p = await getProfile(id).catch(() => null);
    if (p) onContinue(p);
    else setErr("Kein Profil zu diesem Link gefunden.");
  }

  return (
    <section className="flex flex-col gap-6">
      {me && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-accent-soft p-4">
          <span>
            Angemeldet als <strong>{me.name}</strong>
          </span>
          <button type="button" className={primary} onClick={() => onContinue(me)}>
            Weiter
          </button>
        </div>
      )}

      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) onNew(name.trim());
        }}
      >
        <h2 className="text-xl font-semibold">Eigenes Profil anlegen</h2>
        <label className="flex flex-col gap-1">
          <span className="text-sm text-muted">Wie sollen dich andere sehen?</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Dein Name"
            maxLength={60}
            className="rounded-xl border border-line bg-bg px-4 py-3"
          />
        </label>
        <div>
          <button type="submit" className={primary} disabled={!name.trim()}>
            Los geht&apos;s
          </button>
        </div>
      </form>

      <details className="border-t border-line pt-4">
        <summary className="cursor-pointer text-sm text-muted">Schon ein Profil? Mit Link anmelden</summary>
      <form
        className="mt-3 flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          void login();
        }}
      >
        <input
          value={link}
          onChange={(e) => setLink(e.target.value)}
          placeholder="Deinen Profil-Link einfügen"
          className="rounded-xl border border-line bg-bg px-4 py-3"
        />
        <div>
          <button type="submit" className={btn} disabled={!link.trim()}>
            Anmelden
          </button>
        </div>
        {err && <p className="text-urgent">{err}</p>}
      </form>
      </details>
    </section>
  );
}

const QUIZ_PATHS: Record<QuizIcon, ReactNode> = {
  car: (
    <>
      <path d="M5 14.5 6.8 9.2A2 2 0 0 1 8.7 8h6.6a2 2 0 0 1 1.9 1.2L19 14.5" />
      <rect x="3.5" y="13.5" width="17" height="4.5" rx="1.5" />
      <circle cx="7.5" cy="18.5" r="1.5" />
      <circle cx="16.5" cy="18.5" r="1.5" />
    </>
  ),
  meeting: (
    <>
      <circle cx="9" cy="8.5" r="3" />
      <path d="M3.5 19a5.5 5.5 0 0 1 11 0M15.5 5.8a3 3 0 0 1 0 5.4M17.5 14a5.5 5.5 0 0 1 3 5" />
    </>
  ),
  desk: (
    <>
      <rect x="3.5" y="4.5" width="17" height="11.5" rx="2" />
      <path d="M9 19.5h6M12 16v3.5" />
    </>
  ),
  oneliner: <path d="M13 3.5 5.5 13h5.5l-1 7.5 8.5-9.5H13V3.5Z" />,
  voice: (
    <>
      <path d="M4.5 9.5H8l4.5-4v13L8 14.5H4.5z" />
      <path d="M16 9a4.5 4.5 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" />
    </>
  ),
  detailed: (
    <>
      <path d="M4.5 6.5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H9.5l-4 3.5V16.5H6.5a2 2 0 0 1-2-2v-8Z" />
      <path d="M8.5 9.5h7M8.5 12.5h4.5" />
    </>
  ),
  icons: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
      <circle cx="9" cy="10" r="1.5" />
      <path d="M5.5 17.5 10.5 12.5l3 3 2.5-2.5 3.5 4.5" />
    </>
  ),
};

function QuizGlyph({ name }: { name: QuizIcon }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-5 shrink-0 text-accent"
      aria-hidden="true"
      focusable="false"
    >
      {QUIZ_PATHS[name]}
    </svg>
  );
}

function Quiz({
  answers,
  blocked,
  onChange,
  back,
  next,
  busy,
}: {
  answers: Partial<Record<Situation, MediumChoice>>;
  blocked: MediumChoice[];
  onChange: (q: Partial<Record<Situation, MediumChoice>>) => void;
  back: () => void;
  next: () => void;
  busy: boolean;
}) {
  const done = QUIZ.every((q) => answers[q.situation]);
  return (
    <section className="flex flex-col gap-5">
      <h2 className="text-2xl font-semibold">Wie willst du Nachrichten bekommen?</h2>
      <p className="text-muted">Drei kurze Situationen, keine falschen Antworten.</p>
      {QUIZ.map((q) => (
        <fieldset key={q.situation} className="flex flex-col gap-2">
          <legend className="mb-2 flex items-center gap-2 font-medium">
            <QuizGlyph name={q.icon} />
            <span>{q.scene}</span>
          </legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {MEDIUM_CHOICES.filter((m) => !blocked.includes(m.id)).map((m) => {
              const on = answers[q.situation] === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={on}
                  className={`${choice(on)} flex items-center gap-2.5`}
                  onClick={() => onChange({ ...answers, [q.situation]: m.id })}
                >
                  <QuizGlyph name={m.icon} />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>
        </fieldset>
      ))}
      <Nav back={back} next={next} nextDisabled={!done || busy} />
    </section>
  );
}

function LangSelect({
  label,
  value,
  onChange,
}: {
  label: string;
  value: LanguageCode;
  onChange: (v: LanguageCode) => void;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-sm text-muted">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-xl border border-line bg-bg px-4 py-3"
      >
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code}>
            {l.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function Nav({ back, next, nextDisabled }: { back: () => void; next: () => void; nextDisabled?: boolean }) {
  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" className={btn} onClick={back}>
        Zurück
      </button>
      <button type="button" className={primary} disabled={nextDisabled} onClick={next}>
        Weiter
      </button>
    </div>
  );
}

function toggle<T>(list: T[], v: T): T[] {
  return list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
}

