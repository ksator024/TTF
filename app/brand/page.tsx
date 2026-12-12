import type { Metadata } from "next";
import { AppIcon, Wordmark } from "@/design/brand";
import { Button, Chip, Skeleton } from "@/design/ui";
import { Components } from "./Components";

export const metadata: Metadata = { title: "Brand · meant" };

const colors = [
  { token: "--bg", cls: "bg-bg", use: "Seitenhintergrund" },
  { token: "--surface", cls: "bg-surface", use: "Karten, Panels" },
  { token: "--surface-2", cls: "bg-surface-2", use: "Felder, Hover" },
  { token: "--ink", cls: "bg-ink", use: "Text" },
  { token: "--muted", cls: "bg-muted", use: "Sekundärtext" },
  { token: "--line", cls: "bg-line", use: "Linien" },
  { token: "--accent", cls: "bg-accent", use: "Einziger Akzent" },
  { token: "--accent-soft", cls: "bg-accent-soft", use: "Ausgewählt, Chips" },
  { token: "--urgent", cls: "bg-urgent", use: "Nur Dringlichkeit" },
  { token: "--urgent-soft", cls: "bg-urgent-soft", use: "Hintergrund dringend" },
  { token: "--brand-dot", cls: "bg-brand-dot", use: "Der Punkt" },
];

const type = [
  { label: "Marke · Fraunces 700", cls: "font-brand text-5xl font-bold tracking-[-0.03em]", text: "Say what you mean." },
  { label: "Titel · Inter 700 / 28", cls: "text-[28px] font-bold tracking-[-0.02em]", text: "Was meinst du?" },
  { label: "Abschnitt · Inter 600 / 18", cls: "text-lg font-semibold", text: "So verstanden" },
  { label: "Text · Inter 400 / 16", cls: "text-base", text: "Übernimmst du bis Freitag das Layout fürs Messe-Banner?" },
  { label: "Klein · Inter 500 / 13", cls: "text-[13px] font-medium text-muted", text: "Im Meeting · als Zeile zugestellt" },
];

function Label({ children, className = "text-muted" }: { children: React.ReactNode; className?: string }) {
  return <p className={`font-mono text-[11px] uppercase tracking-wider ${className}`}>{children}</p>;
}

export default function BrandPage() {
  return (
    <main className="mx-auto grid w-full max-w-6xl gap-4 p-4 sm:p-8 lg:grid-cols-3">
      <section className="flex min-h-72 flex-col justify-between gap-8 rounded-xl bg-brand-green p-8 text-brand-paper lg:col-span-2">
        <Label className="text-brand-paper/70">Logo</Label>
        <Wordmark tone="inverse" className="text-7xl sm:text-8xl" />
        <p className="max-w-lg text-sm/6 opacity-80">
          Marke in Fraunces, App in Inter. Der Punkt steht für das, was Meant tut: Inhalte auf den Punkt bringen.
        </p>
      </section>

      <section className="flex flex-col justify-between gap-6 rounded-xl bg-surface-2 p-8">
        <Label>App-Icon</Label>
        <div className="flex items-end gap-4">
          <AppIcon size={120} />
          <AppIcon size={60} />
          <AppIcon size={32} />
        </div>
        <Wordmark className="text-4xl" />
      </section>

      <section className="rounded-xl bg-surface p-8 shadow-card lg:col-span-3">
        <Label>Farben · hell und dunkel folgen dem System</Label>
        <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {colors.map((c) => (
            <li key={c.token} className="flex flex-col gap-2">
              <span className={`h-16 rounded-md border border-line ${c.cls}`} />
              <code className="text-xs text-ink">{c.token}</code>
              <span className="text-xs text-muted">{c.use}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-xl bg-surface p-8 shadow-card lg:col-span-2">
        <Label>Typografie</Label>
        <dl className="mt-4 divide-y divide-line">
          {type.map((t) => (
            <div key={t.label} className="grid gap-1 py-4 sm:grid-cols-[200px_1fr] sm:items-baseline sm:gap-6">
              <dt className="font-mono text-[11px] text-muted">{t.label}</dt>
              <dd className={t.cls}>{t.text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="flex flex-col gap-4 rounded-xl bg-surface p-8 shadow-card">
        <Label>Zustände</Label>
        <Button>Senden</Button>
        <Button variant="secondary">Später</Button>
        <div className="flex flex-wrap gap-2">
          <Chip tone="accent">So verstanden</Chip>
          <Chip tone="urgent">Dringend</Chip>
        </div>
        <Skeleton className="h-10" />
        <p className="text-xs text-muted">Fokus-Ring: Tab drücken. Motion 160–240 ms, aus bei „Bewegung reduzieren“.</p>
      </section>

      <section className="flex flex-col gap-4 lg:col-span-3" aria-label="Komponenten">
        <Label>Basis-Komponenten · import aus @/design/ui</Label>
        <Components />
      </section>
    </main>
  );
}
