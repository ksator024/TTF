# profiles – Onboarding & Profil-Link (#29)

**Anmelden** = Profil-Link `/r/<id>` öffnen (oder einfügen). Das Gerät merkt sich das Profil (`localStorage`). Kein Passwort; echte Auth (E-Mail, 2FA) kommt später.

**Neues Profil** in 4 Schritten (`Onboarding.tsx`):

1. Barrieren (schwerhörig, gehörlos, spricht nicht, blind) – schließen unpassende Medien im Quiz aus; „spricht nicht“ überspringt die Stimme.
2. Sprache: Hauptsprache, Sprache für Arbeit/Privat, „verstandene Sprachen im Original lassen“.
3. Medium-Quiz: Auto, Meeting, Schreibtisch → je eine von 4 Darstellungen.
4. Stimmenprofil: Text vorlesen (≥ 10 s) → `POST /api/f/profiles/voice` → ElevenLabs Instant Voice Clone → `voiceId`.

**Speichern (Variante A):** nur in die vorhandenen `Profile`-Felder (`language` = Hauptsprache, `needs` aus Barrieren + Quiz, `verbosity` aus der Schreibtisch-Antwort, `voiceId`). Sprache je Kontext und Medium je Situation liegen bis zur Core-Erweiterung nur lokal (`ttf:profiles:prefs:<id>`). Mapping: `lib/onboarding.ts › toProfile`.

**Wo:** `/stage` → „Profil anlegen / anmelden“ + Profilliste. `/r/<profil>` → eigener Link + Abmelden. Startseite braucht einen Einstieg vom Core (Issue).

**Voice Clone:** ein Aufruf pro Klick, kein Retry, max. 10 MB. Ohne `ELEVENLABS_API_KEY` oder bei Fehler → `{ fallback: "default" }`, Profil bekommt die Standardstimme. Kostet ElevenLabs-Credits bzw. braucht einen Plan mit Instant Voice Cloning.
