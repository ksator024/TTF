# Visuelle Karte (#36)

Für Profile, die zuerst sehen statt lesen oder hören (z. B. gehörlos): große Kernfrage, Fakten als Icon-Kacheln, große Antwort-Buttons. Wenig Text.

`feature.ts` meldet bei der Core-Registry den `OutputAdapter` `output-visual` und die Anzeige `VisualCard` an.

## Verhalten

- **Auswahl (`score`):** `visual` an erster Stelle → 8 (schlägt Chat mit 2). Im Meeting oder bei wenig Zeit nur 2, weil die Kurzform besser passt. `visual` weiter hinten → 3, sonst 0.
- **Text (`render`):** kommt von render-message (#32). Ist es nicht erreichbar, zeigt die Karte die Kernfrage im Original und markiert sie als „nicht übersetzt“.
- **Anzeige:** Absender, Ton als kleiner Chip, Thema, Kernfrage groß. Gleiche Sprache wie der Absender → `intent.summary`, sonst der übersetzte Text. Kontext als Kacheln mit Icon, das aus dem Label kommt (Wann → Uhr, Wo → Pin, Wer → Personen, Uhrzeit im Wert → Uhr). Frist als eigene Kachel, unter 2 h in Dringend-Farbe.
- **Antworten:** Ja/Nein bzw. Optionen als große Buttons. Optimistisch: Auswahl sofort sichtbar, bei Fehler zurückgenommen mit Meldung. Speichern über reply-intent (#38) + `createReply`, ohne Modellaufruf.
- **Geste (#71):** Bei Ja/Nein-Fragen zusätzlich „📷 Mit Geste antworten“ (`GestureReply` aus input-gesture, ohne eigene Buttons). 👍/👎 markieren den passenden Button, ✋ geht als „Später“ (`info`). Ohne Kamera oder mit `?flags=input-gesture:off` erscheint nur die Karte mit ihren Buttons.
- **Zustände:** Skelett beim Laden, Fokus-Ring global, Motion über Tokens (Reduced Motion = 0 ms), hell und dunkel nur über Tokens.
- **Original:** `OriginalView` aus original-view (#37) unter der Karte.
- **Icons:** eigene Linien-Icons in `icons.tsx`, kein Paket.

## Prüfen

1. `/r/<profil mit needs visual zuerst>` öffnen, z. B. das gehörlose Seed-Profil.
2. Karte statt Chat-Bubble: große Frage, Kacheln Uhr/Pin/Frist, Buttons Ja/Nein.
3. Auf „Nein“ tippen → Button aktiv, „Gesendet“. Ohne Verbindung: Meldung, Buttons wieder frei.
