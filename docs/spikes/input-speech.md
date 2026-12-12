# Spike: input-speech (#13)

Sprache → Text auf Laptop-Chrome und iPhone-Safari, für Absender und Antworten; Original-Audio wird gespeichert.

## Entscheidung

**Aufnehmen (MediaRecorder) + ElevenLabs Speech-to-Text (Scribe)** statt Web Speech API.

- Die Web Speech API ist in iPhone-Safari unzuverlässig (bricht ab, braucht Siri, Verhalten je iOS-Version verschieden). Aufnahme + Scribe funktioniert in beiden Browsern gleich.
- Die Original-Aufnahme müssen wir laut SPEC sowieso speichern – mit MediaRecorder haben wir sie automatisch.
- Nachteil: kein Live-Text während des Sprechens, Ergebnis kommt nach dem Beenden (typisch 1–3 s).

**Ablauf:** 🎤 antippen → sprechen → nochmal antippen (oder nach 60 s automatisch) → Aufnahme geht an `POST /api/input-speech` → Text erscheint im Textfeld und kann bearbeitet werden → beim Senden wird das Original per `uploadAudio()` gespeichert (`Original.audioUrl`).

**Fallback:** Das Textfeld funktioniert immer. Kein Mikro, keine Erlaubnis, kein Key oder nichts erkannt → verständliche Meldung, tippen geht weiter.

## Details

- Formate: Chrome nimmt `audio/webm` (Opus) auf, Safari `audio/mp4` (AAC). Scribe kann beide.
- Modell: `scribe_v2`, falls nicht verfügbar einmal `scribe_v1`. Kein weiterer Versuch → keine Schleifen.
- Credits: Aufnahme max. 60 s, Upload max. 10 MB.
- Sprache: optional `?language=de` (verbessert die Erkennung), sonst automatisch. Scribe liefert ISO-639-3 (`deu`), wird auf BCP-47 (`de`) umgesetzt.
- Mikrofon braucht **HTTPS** (auf dem Laptop reicht `localhost`). Auf Vercel automatisch erfüllt.
- Nach der Aufnahme wird das Mikro sofort freigegeben (iPhone: oranger Punkt verschwindet).

## Dateien (`features/input-speech/`)

| Datei | Inhalt |
|---|---|
| `server/stt.ts` | ElevenLabs-Aufruf, `handleTranscribeRequest(Request)` |
| `feature.ts` | Registry-Manifest → `POST /api/f/input-speech` |
| `api/route.ts` | Route Handler (`POST`), falls ohne Registry eingebunden |
| `client/recorder.ts` | `SpeechRecorder` (start/stop/done/cancel), `transcribe()`, `isRecordingSupported()` |
| `adapter.ts` | `createSpeechInput()` → `InputAdapter` (`usage: intent + reply`) mit zusätzlichem `stop()` |
| `SpeechInputField.tsx` | Fertiges Eingabefeld: Textfeld + 🎤, liefert `InputResult` an `onSubmit` – für `compose` und Antworten |
| `dev/server.mjs` + `dev/index.html` | Testseite ohne Abhängigkeiten, optional mit HTTPS fürs iPhone |

## Stand der Tests

| Was | Ergebnis |
|---|---|
| API-Fehlerfälle (kein Audio, kein Key, falsche Methode) | ✅ |
| Mikro verweigert → Meldung, Textfeld bleibt nutzbar | ✅ |
| `pnpm typecheck`, `pnpm build`, Lint | ✅ |
| Erkennung mit Key auf iPhone-Safari (über HTTPS, Testseite) | ✅ |
| Erkennung auf Laptop-Chrome | ⏳ nicht getestet (gleicher Code, webm statt mp4) |

## Selbst testen

Im Repo-Ordner, PowerShell. Key nur in diesem Fenster:

```
$env:ELEVENLABS_API_KEY = Read-Host "ElevenLabs-Key"
node features/input-speech/dev/server.mjs
```

Laptop: `http://localhost:3457`. Für das iPhone mit HTTPS starten (selbst signiertes Zertifikat, liegt außerhalb des Repos):

```
$env:DEV_HTTPS_CERT = "..\dev-cert\cert.pem"; $env:DEV_HTTPS_KEY = "..\dev-cert\key.pem"
node features/input-speech/dev/server.mjs
```

Dann die angezeigte `https://…:3457`-Adresse auf dem iPhone öffnen, Warnung „Diese Verbindung ist nicht privat“ → Details → Website besuchen.

## Für die Einbindung (Core, A)

- Mit der Registry (#18) automatisch unter `/api/f/input-speech` (über `feature.ts`). `SpeechInputField` nutzt diesen Pfad standardmäßig.
- `createSpeechInput()` in die Input-Registry aufnehmen; `SpeechInputField` kann `compose` und die Antwort-Ansicht direkt nutzen.
- ENV: `ELEVENLABS_API_KEY` (wie output-voice).
