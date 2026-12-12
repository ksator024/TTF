"use client";

import type { Situation } from "@/core/contract";
import { MIcon } from "@/features/messenger/icons";
import { SITUATIONS, situationLabel } from "./labels";
import styles from "./situation.module.css";

interface ChipsProps {
  value: Situation;
  lang: "de" | "en";
  busy?: boolean;
  small?: boolean;
  label: string;
  onPick(s: Situation): void;
}

/** Chip-Reihe: genau eine Situation ist aktiv (wie ein Status). */
export function Chips({ value, lang, busy, small, label, onPick }: ChipsProps) {
  return (
    <div role="group" aria-label={label} className={`${styles.chips} ${small ? styles.small : ""}`}>
      {SITUATIONS.map((s) => {
        const { label: text, icon } = situationLabel(s, lang);
        return (
          <button
            key={s}
            type="button"
            className={styles.chip}
            aria-pressed={s === value}
            disabled={busy}
            data-situation={s}
            onClick={() => s !== value && onPick(s)}
          >
            <MIcon name={icon} size={small ? 15 : 18} />
            {text}
          </button>
        );
      })}
    </div>
  );
}
