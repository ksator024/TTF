// Design-System (B) · Medien-Badge: über welches Medium etwas kam bzw. ankommt.
import type { Medium } from "@/core/contract";
import { cx } from "./cx";
import { Icon, type IconName } from "./Icon";

const ICON: Record<Medium, IconName> = {
  text: "text",
  speech: "mic",
  gesture: "hand",
  button: "tap",
  visual: "eye",
};

const LABEL: Record<"de" | "en", Record<Medium, string>> = {
  de: { text: "Text", speech: "Sprache", gesture: "Geste", button: "Button", visual: "Karte" },
  en: { text: "Text", speech: "Voice", gesture: "Gesture", button: "Button", visual: "Card" },
};

type Props = {
  medium: Medium;
  /** Sprache der Beschriftung (BCP-47), Default Deutsch. */
  language?: string;
  /** Nur Icon, Beschriftung bleibt für Screenreader. */
  compact?: boolean;
  className?: string;
};

export function MediumBadge({ medium, language = "de", compact = false, className }: Props) {
  const label = LABEL[/^en(-|$)/i.test(language) ? "en" : "de"][medium];
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 rounded-full border border-line text-[13px] font-medium text-muted",
        compact ? "size-7 justify-center" : "py-0.5 pl-2 pr-2.5",
        className,
      )}
      title={compact ? label : undefined}
    >
      <Icon name={ICON[medium]} className="size-4" />
      {compact ? <span className="sr-only">{label}</span> : label}
    </span>
  );
}
