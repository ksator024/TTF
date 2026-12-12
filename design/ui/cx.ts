/** Klassen zusammenfügen, leere Werte fallen weg. */
export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

/** Gemeinsame Übergänge: Dauer und Kurve aus den Tokens (Reduced Motion = 0 ms). */
export const motion = "duration-[var(--dur-fast)] ease-[var(--ease)]";
