# Spike: input-gesture (#15)

Webcam + MediaPipe Gesture Recognizer im Browser: 👍 / 👎 / ✋ werden zu einer Antwort. **Gesten, keine Gebärdensprache (DGS)** – so auch im Pitch benennen.

## Entscheidung

- **MediaPipe Tasks Vision** (`@mediapipe/tasks-vision@1.3.0`, läuft komplett im Browser, kein Key, keine Kosten). Das mitgelieferte Modell erkennt die Gesten schon von Haus aus: `Thumb_Up`, `Thumb_Down`, `Open_Palm`.
- Bewusst 1.3.0 statt der neuesten 1.4.0: die war erst einen Tag alt und hätte eine Ausnahme von der Paket-Altersregel in `pnpm-workspace.yaml` (Core) gebraucht.
- **Zuordnung:** 👍 → `yes` (Zusage) · 👎 → `no` (Absage) · ✋ → `info` („Später“). Antwort geht als `InputResult` mit `answer` → reply-intent übernimmt die Entscheidung direkt, ohne Modellaufruf.
- **Stabilität:** Eine Geste zählt erst, wenn sie ~0,9 s lang mit mindestens 60 % Sicherheit erkannt wird. Die Anzeige zeigt dabei einen Fortschrittsbalken.
- **Fallback:** Buttons 👍 Zusage / 👎 Absage / ✋ Später sind immer sichtbar – auch ohne Kamera, ohne Erlaubnis oder wenn das Modell nicht lädt.
- Modell (~8 MB) und WASM kommen beim ersten Mal von Google/jsDelivr und landen dann im Browser-Cache. GPU, falls verfügbar, sonst CPU.

## Dateien (`features/input-gesture/`)

| Datei | Inhalt |
|---|---|
| `client/gestures.ts` | `loadRecognizer()`, `GestureWatcher` (start/watch/stop), Zuordnung `GESTURES` |
| `input.ts` | `InputAdapter` für die Client-Registry (`usage: reply`) + `gestureResult()` |
| `GestureReply.tsx` | Fertige Oberfläche: Kamera-Vorschau, Halte-Anzeige, Fallback-Buttons; `onAnswer(InputResult)` |
| `feature.ts` | Registry-Manifest (Feature-Flag `input-gesture`) |
| `dev/` | Testseite ohne Build, optional HTTPS fürs iPhone |

## Stand der Tests

| Was | Ergebnis |
|---|---|
| Modell + WASM laden im Browser (Desktop-Chrome) | ✅ |
| `pnpm typecheck`, `pnpm build`, Lint | ✅ |
| Erkennung mit echter Kamera auf iPhone-Safari (HTTPS, Testseite) | ✅ |
| In der visuellen Karte eingebaut (#71), Flag `input-gesture:off` blendet Kamera aus | ✅ (Desktop, ohne Kamera) |

## Selbst testen

Kein API-Key nötig. Im Repo-Ordner, PowerShell, fürs iPhone mit HTTPS:

```
$env:DEV_HTTPS_CERT = "C:\Users\<du>\Dokumente\hackathon\dev-cert\cert.pem"; $env:DEV_HTTPS_KEY = "C:\Users\<du>\Dokumente\hackathon\dev-cert\key.pem"
node features/input-gesture/dev/server.mjs
```

Angezeigte `https://…:3458`-Adresse auf dem iPhone öffnen, Zertifikatswarnung bestätigen, „📷 Mit Geste antworten“, Kamera erlauben, 👍 ca. 1 s halten.

## Einbinden

`GestureReply` dort einsetzen, wo geantwortet wird – vor allem in der visuellen Karte (`output-visual`, Profil „gehörlos“):

```tsx
import { GestureReply } from "@/features/input-gesture/GestureReply";

<GestureReply language={profile.language} onAnswer={(input) => sendReply(input)} />
```

`sendReply` wie in `output-chat`: `POST /api/f/reply-intent` mit `{ intent, fromId, ...input }`, danach `createReply`.
