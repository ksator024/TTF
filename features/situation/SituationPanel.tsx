"use client";

import { useEffect, useState } from "react";
import type { Situation } from "@/core/contract";
import { onProfile } from "@/core/data";
import type { RolePanelProps } from "@/core/registry/types";
import { Chips } from "./Chips";
import { uiLang } from "./labels";
import { changeSituation } from "./seed";
import styles from "./situation.module.css";

/** Rollen-Route: eigene Situation per Chip setzen; Änderungen anderer Geräte kommen live an. */
export function SituationPanel({ profile }: RolePanelProps) {
  const [situation, setSituation] = useState<Situation>(profile.situation);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const lang = uiLang(profile);

  // Neuer Server-Stand (z. B. nach LiveRefresh) übernimmt die Anzeige.
  const [seen, setSeen] = useState(profile.situation);
  if (seen !== profile.situation) {
    setSeen(profile.situation);
    setSituation(profile.situation);
  }
  useEffect(() => onProfile((p) => setSituation(p.situation), profile.id), [profile.id]);

  async function pick(next: Situation) {
    const prev = situation;
    setSituation(next);
    setBusy(true);
    setError("");
    try {
      await changeSituation({ ...profile, situation: prev }, next);
    } catch (e) {
      setSituation(prev);
      setError((lang === "en" ? "Could not save: " : "Speichern fehlgeschlagen: ") + (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const title = lang === "en" ? "My situation" : "Meine Situation";
  return (
    <section className={styles.panel} aria-label={title}>
      <div className={styles.head}>
        <h2 className={styles.title}>{title}</h2>
      </div>
      <Chips value={situation} lang={lang} busy={busy} label={title} onPick={pick} />
      {error && <p className={styles.error} role="alert">{error}</p>}
    </section>
  );
}
