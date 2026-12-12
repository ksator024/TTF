// Design-System (B) · Chip: Status, Ton, Auswahl. Mit onClick wird er ein Umschalter (aria-pressed).
import type { ReactNode } from "react";
import { cx, motion } from "./cx";
import { Icon, type IconName } from "./Icon";

export type ChipTone = "neutral" | "accent" | "urgent";

const TONE: Record<ChipTone, string> = {
  neutral: "bg-surface-2 text-muted",
  accent: "bg-accent-soft text-accent",
  urgent: "bg-urgent-soft text-urgent",
};

type Props = {
  children: ReactNode;
  tone?: ChipTone;
  icon?: IconName;
  /** Macht den Chip klickbar (Auswahl). */
  onClick?: () => void;
  selected?: boolean;
  disabled?: boolean;
  className?: string;
  title?: string;
};

export function Chip({ children, tone = "neutral", icon, onClick, selected, disabled, className, title }: Props) {
  const base = cx(
    "inline-flex max-w-full items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-medium",
    className,
  );
  const content = (
    <>
      {icon && <Icon name={icon} className="size-4" />}
      <span className="truncate">{children}</span>
    </>
  );
  if (!onClick) {
    return (
      <span className={cx(base, TONE[tone])} title={title}>
        {content}
      </span>
    );
  }
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={!!selected}
      title={title}
      className={cx(
        base,
        "min-h-9 border transition-colors disabled:cursor-default disabled:opacity-50",
        motion,
        selected
          ? "border-accent bg-accent-soft text-accent"
          : "border-line bg-surface text-ink enabled:hover:bg-surface-2",
      )}
    >
      {selected && !icon && <Icon name="check" className="size-4" />}
      {content}
    </button>
  );
}
