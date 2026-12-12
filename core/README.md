# core (nur A)

- `contract/` – gemeinsamer Vertrag: `Intent`, `ReplyIntent`, `Profile`, `Situation`, `Rendering`, `InputAdapter`, `OutputAdapter`
- `mocks/` – Mock-Daten (Happy Path „Demo-Team“) zum Entwickeln ohne Backend

```ts
import type { Intent, Profile } from "@/core/contract";
import { mockIntent, mockProfile } from "@/core/mocks";
```

Änderung am Vertrag nötig → Issue mit Label `core` an A.

## Feature einbinden (Auto-Discovery)

Ein Feature fasst nie globale Dateien an. Es legt nur Dateien in `features/<name>/` ab:

| Datei | Inhalt | Wird gefunden von |
|---|---|---|
| `feature.ts(x)` | `export default defineFeature({ id: "<name>", title, outputs?, OutputView?, RolePanel?, StagePanel?, api?, enabled? })` | `core/registry` (Server) |
| `input.ts` | `export default defineInputs([...])` – InputAdapter, laufen im Browser | `getInputAdapters()` aus `core/registry/inputs` (Client) |

```ts
// features/output-chat/feature.tsx
import { defineFeature } from "@/core/registry/types";
export default defineFeature({ id: "output-chat", title: "Chat", outputs: [chatAdapter], OutputView: ChatView });
```

- `id` = Ordnername, `OutputAdapter.id` = Ordnername (sonst bricht der Build mit klarer Meldung)
- `/r/[profil]`: wählt per `score()` den besten OutputAdapter, zeigt sein `OutputView`, darunter alle `RolePanel`s
- `/stage`: alle `StagePanel`s; ohne Panels eine leere Bühne
- `/api/f/<name>/<...path>` → `api.GET/POST/...` des Features (nur Server, Keys bleiben dort)
- Client-Komponenten in eigene Dateien mit `"use client"`; `feature.ts` selbst läuft auf dem Server
- Vorlage: `features/beispiel/` (Text-Fallback mit Score 1)

## Feature-Flags

Default aus dem Manifest (`enabled`, fehlt → an). Overrides, spätere gewinnen:

1. `TTF_FLAGS="output-voice:off,input-gesture:on"` (Umgebungsvariable, z. B. in Vercel)
2. `?flags=output-voice:off` an `/r/...`, `/stage`, `/api/f/...` – nur für diesen Aufruf, zum Testen
