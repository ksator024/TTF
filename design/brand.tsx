type Tone = "default" | "inverse";

/** Wortmarke „meant.“ – Fraunces 700, runder Punkt. Größe über font-size (z. B. className="text-3xl"). */
export function Wordmark({ className = "", tone = "default" }: { className?: string; tone?: Tone }) {
  const text = tone === "inverse" ? "text-brand-paper" : "text-ink";
  const dot = tone === "inverse" ? "bg-brand-dot" : "bg-accent";
  return (
    <span
      role="img"
      aria-label="meant"
      className={`inline-flex items-baseline whitespace-nowrap font-brand font-bold leading-none tracking-[-0.03em] ${text} ${className}`}
    >
      <span aria-hidden>meant</span>
      <span aria-hidden className={`ml-[0.04em] inline-block size-[0.15em] rounded-full ${dot}`} />
    </span>
  );
}

/** App-Icon „M.“ als Bild (optisch zentriert, aus docs/brand/icons). */
export function AppIcon({ size = 48, className = "" }: { size?: number; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/meant-icon.png" width={size} height={size} alt="meant" className={className} />
  );
}
