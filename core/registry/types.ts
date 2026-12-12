import type { ComponentType } from "react";
import type { InputAdapter, Intent, OutputAdapter, Profile, Rendering } from "@/core/contract";

/** Props für Panels auf der Rollen-Route `/r/[profil]`. */
export interface RolePanelProps {
  profile: Profile;
  /** Ids der aktiven Features – z. B. für `getInputAdapters()` im Client. */
  enabledFeatures: string[];
}

/** Props für Panels auf der Beamer-Route `/stage`. */
export interface StagePanelProps {
  profiles: Profile[];
  enabledFeatures: string[];
}

/** Props für die Anzeige eines Renderings des eigenen OutputAdapters. */
export interface OutputViewProps {
  rendering: Rendering;
  profile: Profile;
  /** Der dargestellte Intent (fehlt → View lädt ihn selbst über `rendering.intentId`). */
  intent?: Intent;
}

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

/** Handler unter `/api/f/<feature>/<...path>`. Läuft nur auf dem Server – Keys bleiben dort. */
export type ApiHandler = (req: Request, ctx: { path: string[] }) => Response | Promise<Response>;

/**
 * Manifest eines Features: `features/<name>/feature.ts(x)` mit `export default defineFeature({...})`.
 * Wird automatisch gefunden – keine globale Datei anfassen.
 * Läuft auf dem Server; Client-Komponenten in eigene Dateien mit "use client" legen.
 */
export interface FeatureManifest {
  /** Muss dem Ordnernamen entsprechen, z. B. "output-chat". */
  id: string;
  title: string;
  /** Default des Feature-Flags. Fehlt → an. Override per `TTF_FLAGS` bzw. `?flags=`. */
  enabled?: boolean;
  /** OutputAdapter dieses Features; `adapter.id` muss `id` entsprechen. */
  outputs?: OutputAdapter[];
  /** Zeigt Renderings mit `adapterId === id` an. */
  OutputView?: ComponentType<OutputViewProps>;
  /** Eigener Bereich auf `/r/[profil]` (z. B. compose, sender-inbox). */
  RolePanel?: ComponentType<RolePanelProps>;
  /** Eigener Bereich auf `/stage` (z. B. demo-stage). */
  StagePanel?: ComponentType<StagePanelProps>;
  /**
   * Eigener Bereich auf der Startseite `/` (z. B. profiles: „Profil anlegen / anmelden“).
   * Ohne Props – Client-Komponente mit "use client", lädt was sie braucht selbst.
   */
  HomePanel?: ComponentType;
  /** API-Routen unter `/api/f/<id>/...`. */
  api?: Partial<Record<HttpMethod, ApiHandler>>;
}

/** Typprüfung für das Manifest – sonst nichts. */
export function defineFeature(manifest: FeatureManifest): FeatureManifest {
  return manifest;
}

/**
 * InputAdapter laufen im Browser: `features/<name>/input.ts` mit
 * `export default defineInputs([...])`. Abruf im Client über `getInputAdapters()`.
 */
export function defineInputs(adapters: InputAdapter[]): InputAdapter[] {
  return adapters;
}
