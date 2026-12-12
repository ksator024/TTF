# Original-Ansicht (#37)

„Original“-Button für jede Ausgabe: Originalsatz, Übersetzung in die Profilsprache und Original-Audio.

## Einbinden (Output-Features)

```tsx
import { OriginalView } from "@/features/original-view/OriginalView";

<OriginalView intent={intent} profile={profile} />
```

- Zeigt zugeklappt nur den Button „Original“. Tipp darauf → Originalsatz (mit Eingabemedium,
  Sprache und Ton), Übersetzung und – falls gesprochen – Audio-Player für `original.audioUrl`.
- Beschriftung Englisch für `en`-Profile, sonst Deutsch.
- `defaultOpen` öffnet sofort (z. B. Bühne), `endpoint` überschreibt die API-URL.

## API

`POST /api/f/original-view` (über `feature.ts`, Core-Registry #18)
Body `{ text, from?, to }` (BCP-47) → `Translation` aus `lang.ts`:
`{ translation: string | null, language, sameLanguage, isFallback? }`.

- Gleiche Basissprache (`de-AT` ↔ `de`) → kein LLM-Aufruf, `sameLanguage: true`.
- Übersetzung per DeepSeek (`DEEPSEEK_API_KEY`), erst beim Öffnen, je Text/Sprache für 10 min
  pro Serverprozess gecacht – mehrfaches Öffnen kostet nur einen Aufruf.
- Ohne Key oder bei Fehler: `translation: null`, `isFallback: true` → Ansicht zeigt sichtbar
  „Übersetzung gerade nicht verfügbar – nur Original“ mit „Erneut versuchen“.
- Ungültige Eingabe → 400, mehr als 4000 Zeichen → 413.
