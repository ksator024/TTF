"use client";

import { useEffect, useRef, useState } from "react";
import type { Intent, Profile } from "@/core/contract";
import { onLocalReset, onProfile } from "@/core/data";
import { deliver, participants, prepare } from "./delivery";
import { Received } from "./Received";
import { Dictation } from "./Dictation";
import styles from "./compose.module.css";

type Props = { profile: Profile; speech: boolean };

export function Compose({ profile, speech }: Props) {
  const [profiles, setProfiles] = useState<Profile[]>();
  const [senderRegistered, setSenderRegistered] = useState(true);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [chosen, setChosen] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [audio, setAudio] = useState<Blob>();
  const [audioLanguage, setAudioLanguage] = useState<string>();
  const [preview, setPreview] = useState<Intent>();
  const [pending, setPending] = useState<"reading" | "sending" | "speech">();
  const [error, setError] = useState("");
  const [sent, setSent] = useState("");
  const active = useRef<AbortController | null>(null);

  useEffect(() => {
    let version = 0;
    async function refresh() {
      const current = ++version;
      try {
        const people = await participants(profile.id);
        if (current !== version) return;
        setSenderRegistered(people.some(p => p.id === profile.id));
        setProfiles(people.filter(p => p.id !== profile.id));
        setFailed(false);
      } catch {
        if (current === version) setFailed(true);
      }
    }
    const unsubscribe = onProfile(refresh);
    const stop = onLocalReset(() => {
      active.current?.abort();
      setChosen([]);
      setPreview(undefined);
      setAudio(undefined);
      setAudioLanguage(undefined);
      setError("");
      setSent("");
      void refresh();
    });
    window.addEventListener("focus", refresh);
    void refresh();
    return () => {
      version++;
      unsubscribe();
      stop();
      window.removeEventListener("focus", refresh);
    };
  }, [profile.id, retry]);

  useEffect(() => () => active.current?.abort(), []);

  const people = profiles?.filter(p => chosen.includes(p.id)) ?? [];
  const valid = senderRegistered && people.length > 0 && people.length === chosen.length && !failed &&
    text.trim().length > 0 && text.length <= 4000;

  function edit() {
    setError("");
    setSent("");
    setPreview(undefined);
  }

  async function submit() {
    if (!valid || active.current || pending) return;
    const task = new AbortController();
    active.current = task;
    setError("");
    setPending(preview ? "sending" : "reading");
    try {
      if (!preview) {
        const result = await prepare(profile.id, chosen, {
          text,
          medium: audio ? "speech" : "text",
          language: (audio && audioLanguage) ? audioLanguage : profile.language,
        }, task.signal);
        if (!task.signal.aborted) setPreview(result);
        return;
      }
      await deliver(preview, audio, task.signal, (audioUrl) => {
        setPreview(cur => cur && cur.id === preview.id
          ? { ...cur, original: { ...cur.original, audioUrl } }
          : cur);
      });
      if (task.signal.aborted) return;
      setSent("Gesendet an " + new Intl.ListFormat("de").format(people.map(p => p.name)) + ".");
      setPreview(undefined);
      setText("");
      setAudio(undefined);
      setAudioLanguage(undefined);
      setChosen([]);
    } catch (err) {
      if (!task.signal.aborted) {
        const fallback = preview
          ? "Versand nicht bestätigt. Bitte erneut versuchen oder die Empfänger prüfen."
          : "Vorschau nicht verfügbar. Dein Entwurf bleibt erhalten.";
        setError(err instanceof Error && err.message ? err.message : fallback);
      }
    } finally {
      active.current = null;
      setPending(undefined);
    }
  }

  const locked = !!pending || !!preview;
  return (
    <div className={styles.panel}>
      <Received id={profile.id} profiles={profiles} />
      <section className={styles.card} aria-label="Neue Nachricht">
        <header><h2>Neue Nachricht</h2><span>Von {profile.name}</span></header>
        {profiles !== undefined && !failed && !senderRegistered && (
          <p role="alert">
            Dieses Profil ist noch nicht in der Datenbank angelegt (nur Demo-Vorschau). Senden ist erst möglich, sobald das Profil gespeichert ist.
          </p>
        )}
        <fieldset disabled={locked}>
          <legend>Empfänger{chosen.length > 0 && ` · ${chosen.length} ausgewählt`}</legend>
          {failed ? <button type="button" onClick={() => setRetry(n => n + 1)}>Profile erneut laden</button> :
            !profiles ? <p>Profile laden …</p> : profiles.length === 0 ?
              <p>Noch keine weiteren Profile vorhanden.</p> :
              <div className={styles.picks}>{profiles.map(person => {
                const selected = chosen.includes(person.id);
                return <label key={person.id} data-selected={selected}>
                  <input type="checkbox" checked={selected} onChange={() => {
                    edit();
                    setChosen(ids => selected ? ids.filter(id => id !== person.id) : [...ids, person.id]);
                  }} />
                  {person.name}
                </label>;
              })}</div>}
        </fieldset>
        {people.length !== chosen.length &&
          <button type="button" disabled={!!pending} onClick={() => { edit(); setChosen(people.map(p => p.id)); }}>
            Nicht mehr verfügbare Profile entfernen
          </button>}
        {preview ? (
          <div className={styles.preview}>
            <div className={styles.meta}>
              <strong>{preview.topic}</strong>
              <span>{{yes_no: "Ja / Nein", info: "Information", choice: "Auswahl"}[preview.kind]}</span>
            </div>
            <p lang={preview.language}>{preview.summary}</p>
            {preview.options && <p>{preview.options.map(o => o.label).join(" · ")}</p>}
            {preview.context.map((item, index) => (
              <div key={index}>{item.icon ? `${item.icon} ` : ""}{item.label} · {item.value}</div>
            ))}
            {preview.deadline && Number.isFinite(Date.parse(preview.deadline)) && (
              <div>Antwort bis {new Date(preview.deadline).toLocaleString("de-AT", {
                timeZone: "Europe/Vienna", dateStyle: "medium", timeStyle: "short",
              })} (Wien)</div>
            )}
            <details>
              <summary>Original · {preview.emotion.label}</summary>
              <p dir="auto">{text}</p>
            </details>
          </div>
        ) : (
          <>
            <label className={styles.message}>Nachricht
              <textarea rows={4} maxLength={4000} value={text} dir="auto" disabled={locked}
                placeholder="Was möchtest du deinem Team sagen?"
                onChange={event => { edit(); setText(event.target.value); }} />
            </label>
            <div className={styles.meta}>
              {speech ? <Dictation language={profile.language} disabled={pending === "reading" || !!audio || !!text.trim()}
                onBusy={busy => setPending(busy ? "speech" : undefined)}
                onResult={(value, recording, detectedLanguage) => {
                  edit();
                  setText(value);
                  setAudio(recording);
                  setAudioLanguage(detectedLanguage);
                }}
                onError={setError} /> : <span>Texteingabe</span>}
              <span>{text.length} / 4000</span>
            </div>
            {audio && <button type="button" disabled={locked} onClick={() => { setAudio(undefined); setAudioLanguage(undefined); }}>Aufnahme entfernen</button>}
            {text.length > 4000 && <p role="alert">Bitte kürze die Nachricht auf 4000 Zeichen.</p>}
          </>
        )}
        <footer>
          {preview && <button type="button" disabled={!!pending} onClick={edit}>Bearbeiten</button>}
          <button type="button" className={styles.primary} onClick={submit} disabled={!valid || !!pending}>
            {pending === "reading" ? "Vorschau wird erstellt …" : pending === "sending" ? "Senden …" :
              preview ? `An ${people.length} senden` : "Vorschau"}
          </button>
        </footer>
        {error && <p role="alert">{error}</p>}
        {sent && <p role="status">{sent}</p>}
      </section>
    </div>
  );
}
