// Design-System (B) · Hülle für alles, was einen Intent zeigt (Intent-Karte, Empfänger-Ansichten, /stage).
// Füllt nur Rahmen, Kopf und Fuß. Inhalt bringt das Feature mit.
import type { ReactNode } from "react";
import type { Medium } from "@/core/contract";
import { Chip } from "./Chip";
import { cx } from "./cx";
import { MediumBadge } from "./MediumBadge";
import { Skeleton } from "./Skeleton";

type Props = {
  /** Kurzes Thema, z. B. „Projektmeeting“. */
  topic: ReactNode;
  /** Ton/Emotion als Chip rechts oben. */
  tone?: string;
  /** Medium, über das der Intent kam oder ankommt. */
  medium?: Medium;
  /** Sprache für Beschriftungen (BCP-47). */
  language?: string;
  /** Fallback statt Live-LLM → sichtbar markieren. */
  fallbackLabel?: string;
  /** Hervorgehoben, z. B. gerade neu oder ausgewählt. */
  highlight?: boolean;
  children: ReactNode;
  /** Unten, abgetrennt: Original, Aktionen. */
  footer?: ReactNode;
  className?: string;
  "aria-label"?: string;
};

export function IntentCardShell({
  topic,
  tone,
  medium,
  language,
  fallbackLabel,
  highlight = false,
  children,
  footer,
  className,
  ...rest
}: Props) {
  return (
    <article
      aria-label={rest["aria-label"]}
      lang={language}
      className={cx(
        "flex min-w-0 flex-col gap-5 rounded-xl border bg-surface p-5 shadow-card sm:p-6",
        highlight ? "border-accent" : "border-line",
        className,
      )}
    >
      <header className="flex flex-wrap items-center gap-2">
        <p className="mr-auto flex min-w-0 items-center gap-2 text-sm font-semibold text-accent">
          <span aria-hidden className="size-2 shrink-0 rounded-full bg-accent" />
          <span className="truncate">{topic}</span>
        </p>
        {medium && <MediumBadge medium={medium} language={language} compact />}
        {tone && (
          <Chip title={tone} className="max-w-[55%]">
            {tone}
          </Chip>
        )}
      </header>
      {fallbackLabel && (
        <Chip tone="urgent" icon="info" className="-mt-2 w-fit">
          {fallbackLabel}
        </Chip>
      )}
      <div className="flex min-w-0 flex-col gap-4">{children}</div>
      {footer && <footer className="flex flex-wrap items-center gap-3 border-t border-line pt-4">{footer}</footer>}
    </article>
  );
}

/** Ladezustand in gleicher Form wie die Karte. */
export function IntentCardSkeleton({ label = "Lädt", className }: { label?: string; className?: string }) {
  return (
    <div
      role="status"
      aria-label={label}
      className={cx("flex flex-col gap-5 rounded-xl border border-line bg-surface p-5 shadow-card sm:p-6", className)}
    >
      <div className="flex items-center gap-2">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="ml-auto h-6 w-24 rounded-full" />
      </div>
      <Skeleton className="h-7 w-11/12" />
      <Skeleton className="h-7 w-2/3" />
      <div className="flex gap-2">
        <Skeleton className="h-8 w-24 rounded-full" />
        <Skeleton className="h-8 w-20 rounded-full" />
      </div>
    </div>
  );
}
