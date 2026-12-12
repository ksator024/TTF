"use client";
// Ansicht der Basis-Komponenten aus @/design/ui (#23). Nur Demo-Inhalte.
import { useState } from "react";
import type { Medium } from "@/core/contract";
import { Button, Chip, Icon, IntentCardShell, IntentCardSkeleton, MediumBadge, Pane } from "@/design/ui";

const media: Medium[] = ["text", "speech", "gesture", "button", "visual"];

export function Components() {
  const [pick, setPick] = useState<string>("Do 10:00");
  const [sending, setSending] = useState(false);

  const send = () => {
    setSending(true);
    window.setTimeout(() => setSending(false), 1200);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Pane title="Button" className="lg:col-span-1">
        <div className="flex flex-wrap items-center gap-3">
          <Button icon="send" loading={sending} onClick={send}>
            {sending ? "Wird gesendet" : "Senden"}
          </Button>
          <Button variant="secondary">Später</Button>
          <Button variant="ghost" icon="eye">
            Original
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="sm">Klein</Button>
          <Button size="lg" icon="check">
            Ja
          </Button>
          <Button disabled>Gesperrt</Button>
        </div>
      </Pane>

      <Pane title="Chip" aside={<Chip tone="accent">So verstanden</Chip>}>
        <div className="flex flex-wrap gap-2">
          <Chip>locker, etwas eilig</Chip>
          <Chip tone="accent" icon="check">
            Zugesagt
          </Chip>
          <Chip tone="urgent" icon="hourglass">
            Bis 15:00
          </Chip>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Auswahl">
          {["Do 10:00", "Fr 9:00", "Mo 14:00"].map((o) => (
            <Chip key={o} onClick={() => setPick(o)} selected={pick === o}>
              {o}
            </Chip>
          ))}
        </div>
      </Pane>

      <Pane title="Medien-Badge">
        <div className="flex flex-wrap gap-2">
          {media.map((m) => (
            <MediumBadge key={m} medium={m} />
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {media.map((m) => (
            <MediumBadge key={m} medium={m} compact />
          ))}
        </div>
      </Pane>

      <Pane title="Intent-Karte · Hülle" className="lg:col-span-2" variant="plain">
        <div className="grid gap-4 md:grid-cols-2">
          <IntentCardShell
            topic="Projektmeeting"
            tone="locker, etwas eilig"
            medium="speech"
            footer={
              <>
                <Button size="sm" variant="ghost" icon="eye">
                  Original
                </Button>
                <span className="ml-auto text-[13px] text-muted">Demo-Daten</span>
              </>
            }
          >
            <p className="text-xl font-semibold leading-snug tracking-tight">Passt dir Donnerstag 10:00 fürs Projektmeeting?</p>
            <div className="flex flex-wrap gap-2">
              <Chip icon="clock">Do 10:00</Chip>
              <Chip icon="pin">Raum 2</Chip>
              <Chip tone="urgent" icon="hourglass">
                bis 15:00
              </Chip>
            </div>
          </IntentCardShell>
          <IntentCardSkeleton />
        </div>
      </Pane>

      <Pane title="Pane" aside={<Button size="sm" variant="ghost">Alle</Button>}>
        <p className="text-sm text-muted">Rahmen für Panels auf /r/[profil] und Spalten auf /stage. Titel und rechter Slot optional.</p>
        <p className="flex items-center gap-2 text-sm text-ink">
          <Icon name="info" className="size-4 text-accent" />
          Import aus <code className="text-[13px]">@/design/ui</code>
        </p>
      </Pane>
    </div>
  );
}
