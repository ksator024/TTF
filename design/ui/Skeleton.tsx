// Design-System (B) · Skelett-Block für Ladezustände. Puls aus bei „Bewegung reduzieren“.
import { cx } from "./cx";

export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden className={cx("block rounded-md bg-surface-2 motion-safe:animate-pulse", className)} />;
}
