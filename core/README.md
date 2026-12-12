# core (nur A)

- `contract/` – gemeinsamer Vertrag: `Intent`, `ReplyIntent`, `Profile`, `Situation`, `Rendering`, `InputAdapter`, `OutputAdapter`
- `mocks/` – Mock-Daten (Happy Path „Demo-Team“) zum Entwickeln ohne Backend

```ts
import type { Intent, Profile } from "@/core/contract";
import { mockIntent, mockProfile } from "@/core/mocks";
```

## Daten (`core/data/`, Supabase)

- Schema: `supabase/migrations/0001_init.sql` (Tabellen `profiles`, `intents`, `replies`, Realtime, Bucket `audio`) → im Supabase SQL-Editor ausführen.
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
