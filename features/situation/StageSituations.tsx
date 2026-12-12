"use client";

import { useEffect, useState } from "react";
import type { Profile, Situation } from "@/core/contract";
import { listProfiles, onLocalReset, onProfile } from "@/core/data";
import type { StagePanelProps } from "@/core/registry/types";
import { Chips } from "./Chips";
import { changeSituation, seedDemoTeam } from "./seed";
import styles from "./situation.module.css";

/** Ersetzt bzw. ergänzt Profile nach `id`, Reihenfolge bleibt. */
function merge(list: Profile[], updates: Profile[]): Profile[] {
  const out = [...list];
  for (const p of updates) {
    const i = out.findIndex((x) => x.id === p.id);
    if (i >= 0) out[i] = p;
    else out.push(p);
  }
  return out;
}

/** Bühne: Seed „Demo-Team“ laden + Situation aller Teilnehmer live sehen und umschalten. */
export function StageSituations({ profiles: initial }: StagePanelProps) {
  const [profiles, setProfiles] = useState<Profile[]>(initial);
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    // Lokaler Modus: der Server kennt localStorage nicht → im Browser nachladen.
    let alive = true;
    listProfiles()
      .then((ps) => alive && ps.length && setProfiles((cur) => merge(cur, ps)))
      .catch(() => {});
    const stops = [
      onProfile((p) => setProfiles((cur) => merge(cur, [p]))),
      onLocalReset(() => setProfiles(initial)),
    ];
    return () => {
      alive = false;
      stops.forEach((stop) => stop());
    };
  }, [initial]);

  async function seed() {
    setBusy("seed");
    setError("");
    setNote("");
    try {
      const ps = await seedDemoTeam();
      setProfiles((cur) => merge(cur, ps));
      setNote(`Seed „Demo-Team“ geladen: ${ps.map((p) => p.name).join(", ")}`);
    } catch (e) {
      setError("Seed fehlgeschlagen: " + (e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function pick(p: Profile, next: Situation) {
    setBusy(p.id);
    setError("");
    setProfiles((cur) => merge(cur, [{ ...p, situation: next }]));
    try {
      await changeSituation(p, next);
    } catch (e) {
      setProfiles((cur) => merge(cur, [p]));
      setError(`${p.name}: Speichern fehlgeschlagen: ${(e as Error).message}`);
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className={styles.panel} aria-label="Situationen">
      <div className={styles.head}>
        <h2 className={styles.title}>Situationen</h2>
        <button type="button" className={styles.button} onClick={seed} disabled={busy !== null}>
          {busy === "seed" ? "Lädt …" : "Seed „Demo-Team“ laden"}
        </button>
      </div>
      <ul className={styles.people}>
        {profiles.map((p) => (
          <li key={p.id} className={styles.person}>
            <span className={styles.name}>{p.name}</span>
            <Chips
              small
              value={p.situation}
              lang="de"
              busy={busy !== null}
              label={`Situation von ${p.name}`}
              onPick={(s) => pick(p, s)}
            />
          </li>
        ))}
      </ul>
      {note && <p className={styles.note} role="status">{note}</p>}
      {error && <p className={styles.error} role="alert">{error}</p>}
    </section>
  );
}
