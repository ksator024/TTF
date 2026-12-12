// Design-System (B) · Button. Ein Akzent: primary ist die eine Hauptaktion pro Fläche.
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cx, motion } from "./cx";
import { Icon, type IconName } from "./Icon";

export type ButtonVariant = "primary" | "secondary" | "ghost";
export type ButtonSize = "sm" | "md" | "lg";

const VARIANT: Record<ButtonVariant, string> = {
  primary: "bg-accent text-on-accent enabled:hover:opacity-90",
  secondary: "border border-line bg-surface text-ink enabled:hover:bg-surface-2",
  ghost: "text-accent enabled:hover:bg-accent-soft",
};

const SIZE: Record<ButtonSize, string> = {
  sm: "h-9 gap-1.5 px-3.5 text-[13px]",
  md: "h-11 gap-2 px-5 text-sm",
  lg: "h-14 gap-2.5 px-6 text-base",
};

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  /** Zeigt einen Spinner, sperrt den Button und setzt aria-busy. */
  loading?: boolean;
  /** Volle Breite. */
  block?: boolean;
  children?: ReactNode;
};

export function Button({
  variant = "primary",
  size = "md",
  icon,
  loading = false,
  block = false,
  disabled,
  className,
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cx(
        "inline-flex select-none items-center justify-center rounded-full font-semibold",
        "transition-[background-color,opacity,color] disabled:cursor-default disabled:opacity-50",
        motion,
        VARIANT[variant],
        SIZE[size],
        block && "w-full",
        className,
      )}
      {...rest}
    >
      {loading ? <Spinner /> : icon ? <Icon name={icon} className={size === "lg" ? "size-6" : "size-[1.15em]"} /> : null}
      {children}
    </button>
  );
}

function Spinner() {
  return (
    <span
      aria-hidden
      className="size-[1.1em] rounded-full border-2 border-current border-r-transparent motion-safe:animate-spin"
    />
  );
}
