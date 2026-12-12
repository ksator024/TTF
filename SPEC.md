# Spec

> Schreibt A beim Kickoff. Nur das **Was** – Status steht im Board und in `STATUS.md`, nie hier.

## Ziel

**Intent** überträgt nicht die Nachricht, sondern die **Absicht**: Der Absender spricht oder tippt frei, ein LLM macht daraus ein strukturiertes Intent-Objekt, und jeder Empfänger bekommt daraus eine eigene Nachricht – passend zu Sprache, Bedürfnis (z. B. gehörlos) und aktueller Situation. Antworten laufen genauso als Absicht zurück; Original und Emotion gehen dabei nie verloren.

Zielgruppe: mehrsprachige Teams; Pitch-Argument Barrierefreiheit. Kern: **Medien-Unabhängigkeit** – jedes Medium (Sprache, Text, Geste, später Gebärde, Neuralink …) ist nur ein Adapter vor bzw. nach der Absicht.

## Grundsätze (gelten für jedes Feature)

- **Echt statt Simulation:** Die Demo ist nur ein Datensatz (Seed „Demo-Team“), kein Skript. Alles funktioniert mit beliebigen Profilen und Inhalten.
- **Keine Personennamen im Code** außer in Seed-Daten. Darstellung ergibt sich nur aus `Intent` + `Profile` + `Situation`.
- **Adapter-Prinzip:** `InputAdapter` (Medium → Intent/ReplyIntent), `OutputAdapter` (Intent + Profil → Darstellung). Neues Medium = neuer Adapter in `features/<name>/`.
- **Original + Emotion bleiben erhalten:** Jedes Intent trägt `original` (Text/Transkript, Audio, Eingabemedium) und `emotion`; jeder Empfänger kann das Original öffnen.
- **Live-LLM:** Inhalte werden live erzeugt; ein Fallback-Beispiel ist nur für Notfälle und sichtbar als solches markiert.
- **Daten persistent + Realtime:** Reload und Gerätewechsel verlieren nichts.
- Situation wird manuell gesetzt (wie ein Status); automatische Erkennung = später.

## Happy Path

Aufbau: Anna (Absenderin, Laptop) · Ben (gehörlos, Laptop + Webcam) · Carla (im Auto, iPhone) · David (Englisch, Laptop) · Beamer zeigt `/stage`.

1. **Anna spricht frei:** „äh, schau mal ob Do zehn passt fürs Projektmeeting, Raum 2, sag bis drei Bescheid“ → wählt Ben, Carla, David.
2. **Intent-Karte** erscheint bei Anna und auf dem Beamer: Thema · Bedarf Ja/Nein · Frist 15:00 · Kontext Raum 2, Do 10:00 · Emotion „locker, etwas eilig“ · Original (Text + Audio).
3. **Senden → jeder bekommt dieselbe Absicht anders:** Ben eine visuelle Karte mit Icons · Carla hört sie in Annas Stimme im passenden Ton · David eine ausführliche Chatnachricht auf Englisch (Tipp auf „Original“ → Annas Satz + Übersetzung).
4. **Antworten im eigenen Medium:** Ben zeigt 👍 in die Webcam → Zusage · Carla sagt „passt“ → Zusage · David tippt „can't, Friday?“ → Absage + Gegenvorschlag.
5. **Rückweg bei Anna:** „✅ 2/3 zugesagt · David schlägt Fr vor“ – live aktualisiert.
6. **Punchline:** Carlas Situation „Auto“ → „Meeting“ → dieselbe Absicht erscheint als eine Zeile mit [Ja] [Nein].

## Features

| Feature (`feat:<name>`) | Ziel | Fertig, wenn |
|---|---|---|
| `input-speech` (spike) | Sprache → Text auf Laptop-Chrome und iPhone-Safari, für Absender und Antworten; Original-Audio wird gespeichert | Mikro antippen, Satz sprechen → Text erscheint auf beiden Gerätetypen; Fallback Textfeld |
| `output-voice` (spike) | Darstellung als Sprachausgabe via ElevenLabs mit Voice-ID aus dem Profil, Ton passend zur Emotion | Nachricht kommt an → iPhone spielt sie nach einmaligem „🔊 Ton aktivieren“ automatisch ab |
| `input-gesture` (spike) | Webcam + MediaPipe → 👍 / 👎 / ✋ als Antwort | 👍 in die Kamera → Zusage erscheint beim Absender; Fallback Buttons |
| `intent-extract` | Freitext → Intent (DeepSeek, JSON) inkl. Emotion + Intent-Karte | Beliebiger Satz → Karte mit Thema, Bedarf, Frist, Kontext, Emotion, Original; erkennt Ja/Nein, Auswahl, Info |
| `compose` | Absender-Ansicht: eingeben/sprechen, Empfänger wählen, senden | 2 Profile wählen, senden → Intent gespeichert und bei beiden Empfängern sichtbar |
| `profiles` | Profile anlegen/wählen, Situation umschalten, Seed „Demo-Team“ | Neues Profil anlegen und per Link auf anderem Gerät öffnen; Situation per Chip umschalten wirkt sofort |
| `render-message` | Intent + Profil + Situation → Darstellung `{text, sprache, länge, medium, aktionen}` mit Ton/Emotion | Gleicher Intent → für 3 Profile 3 sichtbar verschiedene Darstellungen |
| `output-chat` | Ausführlicher Chat in Profilsprache + Textantwort | EN-Profil sieht englische Bubble mit allen Details und kann antworten |
| `output-buttons` | Kurzform + Aktionsbuttons (Meeting / wenig Zeit) | Situation „Meeting“ → eine Zeile + [Ja] [Nein]; Klick sendet Antwort |
| `output-visual` | Visuelle Karte für Profil mit Bedarf „visuell“ (große Kernfrage, Icons) | Profil „gehörlos“ sieht Icon-Karte statt Fließtext |
| `original-view` | „Original“ in jeder Ausgabe: Text, Übersetzung, Audio | Tipp auf „Original“ → Originalsatz + Übersetzung; Audio abspielbar |
| `reply-intent` | Freie Antwort (Text/Sprache/Geste/Button) → `ReplyIntent` | „passt“ → Zusage · „can't, Friday?“ → Absage + Gegenvorschlag Fr |
| `sender-inbox` | Rückweg gebündelt beim Absender | Absender sieht „✅ 2/3 zugesagt · David schlägt Fr vor“, live aktualisiert |
| `demo-stage` | Beamer-Ansicht `/stage`: Intent-Karte + alle Panes live, Reset, „Ton auf Stage“ | `/stage` zeigt alle Teilnehmer live; Reset leert den Verlauf |

Dazu Core (A: Vertrag, Gerüst, Auto-Discovery/Registry/Routen, Daten + Sync) und Design (B: Branding/Tokens, Basis-Komponenten).

**Kürzungsreihenfolge bei Zeitnot:** `input-gesture` → Buttons · `demo-stage` → Split-Screen der Rollen · `output-visual` → `output-buttons` · Voice-Clone → Standardstimme.

## Später (nicht anlegen)

Gebärden-Ausgabe · echte DGS-Erkennung · Emotion aus Stimmlage · Intent-Karte korrigieren · automatische Situationserkennung · echte Auth · native iOS-App · Neuralink (nur Slide)
