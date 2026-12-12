# Entscheidungen

> Eine Zeile pro Entscheidung oder Abweichung von einem Default. Erste Zeile beim Kickoff: der Stack.

| Datum | Entscheidung | Grund | Wer |
|---|---|---|---|
| 2026-12-12 | Stack: Next.js (TypeScript, pnpm, Tailwind) | Team kennt es, API-Routes halten Keys serverseitig, liefert typecheck/build/lint | A |
| 2026-12-12 | Hoster: Vercel Pro | Deploy pro Push, Preview-URL pro PR, Instant Rollback für `/rollback`, lange Function-Timeouts | A |
| 2026-12-12 | Daten + Realtime: Supabase (Postgres, Realtime, Storage für Audio), Fallback lokal per BroadcastChannel | Persistenz + Sync zwischen Geräten, gratis; Fallback erlaubt Split-Screen ohne Netz | A |
| 2026-12-12 | LLM: DeepSeek (OpenAI-kompatibel, JSON-Modus) | vorhanden, günstig | A |
| 2026-12-12 | Sprache: ElevenLabs (TTS, ggf. STT) + Web Speech API; Gesten: MediaPipe im Browser | vorhanden bzw. gratis; Details klären die Spikes | A |
| 2026-12-12 | Demo: echte Geräte (Rollen-Routen) + Beamer-Ansicht `/stage`, Fallback Split-Screen | wirkt echt, gleicher Code für Plan B | A |
| 2026-12-12 | Keine Demo-Simulation: Profile statt fester Personen, Situation manuell, Login nur per Profil-Link | System soll auch außerhalb der Demo funktionieren; echte Auth später | A |
| 2026-12-12 | Gesten statt DGS-Erkennung (👍/👎/✋) | volle Gebärdenerkennung in 7 h nicht machbar; im Pitch ehrlich benennen | A |
| 2026-12-12 | Gemeinsamer Vertrag in `core/contract`, Mocks in `core/mocks`, Import über `@/core/...`; Minimal-`package.json` (nur TypeScript) vor dem Next-Gerüst | Features sind sofort entblockt, CI prüft typecheck ab jetzt; #17 baut Next darauf auf | A |
| 2026-12-12 | Kein Apple-Native | zweiter Stack + Signing zu teuer, Safari kann Mikro/Kamera/Audio | A |
| 2026-12-12 | Team: 3 Tech (ksator024 = A, Kaknase = LLM, miles632 = Medien) + 2 Branding/UI (xxmatze101xx ≈ B, sevsio ≈ D); Rollen B/D locker | tatsächliche Besetzung | A |
| 2026-12-12 | Issues beim Kickoff vorab zugewiesen statt erst per `/task` | Tech-Kapazität knapp, klare Startwelle; `/task` funktioniert mit eigener Zuweisung weiter | A |
| 2026-12-12 | Kürzungen: #33 in #32 aufgegangen · #15 Geste nur wenn Spike bis Halbzeit läuft (sonst Buttons) · #37 zuerst nur Text | ~12 h Tech-Kapazität statt ~17 h geplant | A |
| 2026-12-12 | Daten: Supabase-Zugriff direkt aus dem Client über `@/core/data` (anon key, RLS offen, kein Auth); Nested-Felder (emotion, original, context, options) als jsonb; Audio-Bucket öffentlich | schnellste Umsetzung für Demo, Realtime direkt nutzbar; API-Routes nur wo Keys serverseitig bleiben müssen (LLM, TTS) | A |
| 2026-12-12 | Lokaler Fallback = kompletter Datenweg (localStorage + BroadcastChannel) hinter denselben `@/core/data`-Funktionen; automatisch ohne Supabase-Env, sonst per `NEXT_PUBLIC_DATA_MODE=local` oder `setDataMode("local")` | Features brauchen keinen eigenen Fallback-Code; Split-Screen-Demo läuft ohne Netz | A |
| 2026-12-12 | Branding „Meant“: Fraunces für Marke, Inter für App, Waldgrün + Lindgrün-Punkt, Icon „M.“ → `docs/brand/` | Werkzeug-Charakter, Punkt = auf den Punkt bringen | B |
| 2026-12-12 | #22 Design-System: Tokens in `app/globals.css`, Fonts über `design/fonts.ts` (einzige Änderung in `app/layout.tsx`: Font-Variablen am `<html>`), App-Icon/Favicon in `app/`, Beispielseite `/brand`; Branch `claude/…` statt `b/22-…` | Fonts und Icons brauchen Root-Dateien; Branch-Name durch Cloud-Session vorgegeben | B |
| 2026-12-12 | Deploy per GitHub Action + Vercel CLI statt Vercel-Git-Integration (`.github/workflows/deploy.yml`: `main` → Production, PRs → Preview; einziges Secret `VERCEL_TOKEN`; `deploy` kein Required Check) | Repo auf persönlichem Account, Import in Matteos Team nicht möglich | A |
| 2026-12-12 | Auto-Discovery per Turbopack `import.meta.glob` über `features/*/feature.ts(x)` (+ `input.ts` für Client), Flags: Manifest → `TTF_FLAGS` → `?flags=`; API unter `/api/f/<feature>`; Rollen-Route liest Profile aus `@/core/data`, Fallback Seed-Mocks | kein Codegen, keine globalen Dateien pro Feature; Flags ohne Redeploy testbar | A |
| 2026-12-12 | #88 Startseite: neuer Registry-Slot `HomePanel` (ohne Props) + echte Profile; solange `features/profiles` den Slot nicht setzt, bindet `app/page.tsx` `Onboarding` übergangsweise direkt ein · `Profile` optional um `languageByContext` + `mediumBySituation` erweitert (Migration 0002, Spalten nur geschrieben wenn gesetzt) | Core fasst den Feature-Ordner von profiles nicht an; Migration bricht ohne Einspielen nichts | A |
| 2026-12-12 | #23 Basis-Komponenten in `design/ui/` (Button, Chip, Medien-Badge, Pane, Intent-Karte-Hülle, Skelett, Icons), Ansicht auf `/brand` (`app/brand/`); eigene Linien-Icons statt Icon-Paket | Design-System gehört B, `/brand` ist die Beispielseite aus #22; keine neue Dependency | B |
| 2026-12-12 | #101 Messenger: eigene Blasen je `adapterId` statt der `OutputView`s der Adapter (Darstellung über Registry `pickOutput` unverändert, Antworten über reply-intent); Seed „Messe-Team“ (Lisa, Tom, Aiko, Markus) im Feature wie im Design-Board; Route `/app` per Core-Issue #102 | Messenger soll sich wie ein normaler Chat anfühlen (Board-Freigabe), Demo-Pfad folgt dem Board | B |
| 2026-12-12 | #180 nach 16:00 gemerged (Feature statt Fix): `busy` heißt im Messenger „Sport 🚴“, Medienwahl Text/Sprache/Karte in „Normal“ | Ausnahme vom Fix-Fenster, von Matteo freigegeben; nur `features/messenger/` | B |
