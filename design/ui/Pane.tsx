// Design-System (B) · Pane: Rahmen für einen Bereich (Panel auf /r/[profil], Spalte auf /stage).
import type { ReactNode } from "react";
import { cx } from "./cx";

type Props = {
  /** Überschrift, klein und ruhig. Fehlt → kein Kopf. */
  title?: ReactNode;
  /** Rechts im Kopf, z. B. Chip oder Ghost-Button. */
  aside?: ReactNode;
  children: ReactNode;
  /** "card" = Fläche mit Schatten, "plain" = nur Abstand (in Karten verschachtelt). */
  variant?: "card" | "plain";
  as?: "section" | "div" | "aside";
  className?: string;
  "aria-label"?: string;
};

export function Pane({ title, aside, children, variant = "card", as: Tag = "section", className, ...rest }: Props) {
  return (
    <Tag
      aria-label={rest["aria-label"]}
      className={cx(
        "flex min-w-0 flex-col gap-4",
        variant === "card" && "rounded-xl border border-line bg-surface p-5 shadow-card sm:p-6",
        className,
      )}
    >
      {(title || aside) && (
        <header className="flex min-h-8 items-center justify-between gap-3">
          {title && <h2 className="truncate text-[13px] font-semibold uppercase tracking-wider text-muted">{title}</h2>}
          {aside}
        </header>
      )}
      {children}
    </Tag>
  );
}
