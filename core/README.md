# core (nur A)

- `contract/` – gemeinsamer Vertrag: `Intent`, `ReplyIntent`, `Profile`, `Situation`, `Rendering`, `InputAdapter`, `OutputAdapter`
- `mocks/` – Mock-Daten (Happy Path „Demo-Team“) zum Entwickeln ohne Backend

```ts
import type { Intent, Profile } from "@/core/contract";
import { mockIntent, mockProfile } from "@/core/mocks";
```

## Daten (`core/data/`, Supabase)

- Schema: `supabase/migrations/0001_init.sql` (Tabellen `profiles`, `intents`, `replies`, Realtime, Bucket `audio`) + `0002_profile_context.sql` (Profil: `languageByContext`, `mediumBySituation`) → im Supabase SQL-Editor ausführen.
- Env in `.env.local`: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Dashboard → Project Settings → API).

```ts
import { createIntent, listIntentsFor, createReply, onReply, uploadAudio, setSituation } from "@/core/data";

const audioUrl = await uploadAudio(blob);              // → abspielbare URL für Original.audioUrl
const intent = await createIntent({ ...extracted, original: { text, audioUrl, medium: "speech" } });
const stop = onReply((r) => console.log(r), intent.id); // live; stop() im Cleanup
```

### Realtime + lokaler Fallback (#21)

- Live-Updates über ein `SyncChannel`-Interface: `onIntent`, `onIntentFor(profilId, cb)`, `onReply(cb, intentId?)`, `onProfile(cb, profilId?)`.
- Ohne Supabase-Env (oder `NEXT_PUBLIC_DATA_MODE=local`, oder im Browser `setDataMode("local")` + Reload) laufen **alle** Funktionen aus `@/core/data` lokal: localStorage + BroadcastChannel. Zwei Tabs im selben Browser synchronisieren dann ohne Netz (Split-Screen-Fallback). Audio wird lokal als Data-URL gespeichert.
- `getDataMode()` zeigt den aktiven Modus, `resetLocal()` leert die lokalen Daten in allen Tabs (`onLocalReset` hört darauf).

```ts
useEffect(() => onIntentFor(profil.id, (i) => setIntents((xs) => [i, ...xs])), [profil.id]);
```

Änderung am Vertrag nötig → Issue mit Label `core` an A.

## Feature einbinden (Auto-Discovery)

Ein Feature fasst nie globale Dateien an. Es legt nur Dateien in `features/<name>/` ab:

| Datei | Inhalt | Wird gefunden von |
|---|---|---|
| `feature.ts(x)` | `export default defineFeature({ id: "<name>", title, outputs?, OutputView?, RolePanel?, StagePanel?, HomePanel?, api?, enabled? })` | `core/registry` (Server) |
| `input.ts` | `export default defineInputs([...])` – InputAdapter, laufen im Browser | `getInputAdapters()` aus `core/registry/inputs` (Client) |

```ts
// features/output-chat/feature.tsx
import { defineFeature } from "@/core/registry/types";
export default defineFeature({ id: "output-chat", title: "Chat", outputs: [chatAdapter], OutputView: ChatView });
```

- `id` = Ordnername, `OutputAdapter.id` = Ordnername (sonst bricht der Build mit klarer Meldung)
- `/r/[profil]`: wählt per `score()` den besten OutputAdapter, zeigt sein `OutputView`, darunter alle `RolePanel`s
- `/stage`: alle `StagePanel`s; ohne Panels eine leere Bühne
- `/`: alle `HomePanel`s (ohne Props), darunter alle Profile (`allProfiles()`) + Link zur Bühne
- `/api/f/<name>/<...path>` → `api.GET/POST/...` des Features (nur Server, Keys bleiben dort)
- Client-Komponenten in eigene Dateien mit `"use client"`; `feature.ts` selbst läuft auf dem Server
- Vorlage: `features/beispiel/` (Text-Fallback mit Score 1)

## Feature-Flags

Default aus dem Manifest (`enabled`, fehlt → an). Overrides, spätere gewinnen:

1. `TTF_FLAGS="output-voice:off,input-gesture:on"` (Umgebungsvariable, z. B. in Vercel)
2. `?flags=output-voice:off` an `/r/...`, `/stage`, `/api/f/...` – nur für diesen Aufruf, zum Testen
