# Spike: output-voice (#14)

Sprachausgabe über ElevenLabs mit Voice-ID aus dem Profil, Ton passend zur Emotion, Autoplay auf dem iPhone.

## Entscheidung

- **Server:** API-Route `POST /api/output-voice` mit `{ text, voiceId?, emotion?, language? }` → `audio/mpeg`. Der Key bleibt auf dem Server (`ELEVENLABS_API_KEY`).
- **Modelle:** zuerst `eleven_v3` mit Audio-Tag vor dem Text (z. B. `[excited] …`). Scheitert das, einmal `eleven_flash_v2_5`, wo der Ton über `voice_settings` (style, speed, stability) läuft. Höchstens 2 Aufrufe pro Nachricht, gleiche Nachricht kommt aus dem Cache, Text max. 800 Zeichen → keine Schleifen, Credits geschützt.
- **Emotion:** Die freie Emotion des Intents (z. B. „locker, etwas eilig“) wird per Stichwort auf 8 Stimmungen abgebildet: neutral, calm, happy, excited, urgent, serious, sad, annoyed. Bei mehreren gewinnt die stärkere (eilig vor locker).
- **iPhone-Autoplay:** Einmal „🔊 Ton aktivieren“ tippen → ein `<audio>`-Element spielt Stille ab und ist damit freigeschaltet. Alle späteren Nachrichten laufen über genau dieses Element, ohne erneutes Tippen. Bewusst `<audio>` statt Web Audio, weil Web Audio vom Stummschalter des iPhones stummgeschaltet wird. Nach einem Reload muss man erneut tippen.
- **Fallback:** Kein Key, Fehler, Credits leer oder Text zu lang → Server antwortet `{ fallback: "browser", reason }`, der Client liest mit der Browser-Stimme (`speechSynthesis`) vor, Ton grob über Tempo/Tonhöhe.

## Dateien (`features/output-voice/`)

| Datei | Inhalt |
|---|---|
| `server/tts.ts` | ElevenLabs-Aufruf, Emotion → Stimmung, Cache, `handleVoiceRequest(Request)` |
| `api/route.ts` | Next.js Route Handler (`POST`), nutzt `handleVoiceRequest` |
| `adapter.ts` | `outputVoice: OutputAdapter` (score: Auto 10, Meeting 0, gehörlos 0) + `toVoiceRequest(rendering, sender)` |
| `client/player.ts` | `VoicePlayer`: `unlock()`, `speak()` mit Warteschlange, Browser-Fallback |
| `VoiceOutput.tsx` | React-Komponente `<VoiceOutput rendering sender />`: Button „Ton aktivieren“, spielt neue Renderings automatisch ab |
| `dev/server.mjs` + `dev/index.html` | Testseite ohne Abhängigkeiten, bis das Next.js-Gerüst steht |

## Stand der Tests

| Was | Ergebnis |
|---|---|
| Emotion → Stimmung | ✅ getestet („locker, etwas eilig“ → urgent, „begeistert“ → excited …) |
| Ohne Key → Browser-Fallback, auch bei Nachricht 5 s nach dem Tippen | ✅ Desktop-Chrome |
| Echter ElevenLabs-Aufruf mit Key | ✅ Laptop (Testseite) |
| Autoplay auf echtem iPhone nach einmaligem „Ton aktivieren“ | ✅ iPhone-Safari über Hotspot (Testseite) |
| In der Next.js-App | ⏳ sobald die Route eingehängt ist (siehe unten) |

## Selbst testen

Im Repo-Ordner, PowerShell. Der Key wird nur in diesem Fenster gesetzt und landet in keiner Datei:

```
$env:ELEVENLABS_API_KEY = Read-Host "ElevenLabs-Key"
node features/output-voice/dev/server.mjs
```

Dann `http://localhost:3456` öffnen. Für das iPhone die angezeigte WLAN-Adresse öffnen (gleiches WLAN), „🔊 Ton aktivieren“ tippen, dann „Nachricht in 5 s simulieren“ und nicht mehr tippen.

## Für die Einbindung (Core, A)

- Next.js bedient Routen nur aus `app/`. Bis die Auto-Discovery steht, braucht es eine Zeile in `app/api/output-voice/route.ts`: `export { POST, runtime } from "@/features/output-voice/api/route";`
- `outputVoice` aus `features/output-voice/adapter.ts` in die Output-Registry aufnehmen.
- ENV: `ELEVENLABS_API_KEY` (steht schon in `.env.example`), optional `ELEVENLABS_DEFAULT_VOICE_ID`.
- `adapter.render()` ist ein Platzhalter, bis `render-message` (#31) steht; danach kommt das Rendering von dort, `toVoiceRequest` bleibt gleich.
- Mock-Voice-IDs wie `VOICE_ID_ANNA` sind ungültig → es wird automatisch die Standardstimme genommen. Für die Demo echte Voice-IDs in den Seed eintragen.
