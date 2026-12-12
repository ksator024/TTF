# Antworten auswerten (#38)

`feature.ts` stellt über die Core-Registry (#18) `POST /api/f/reply-intent`
bereit. Der Handler gibt ein `ReplyIntent` aus `@/core/contract` zurück.
Die aufrufende Funktion kann es mit `createReply` speichern. Die Auswertung
selbst schreibt keine Daten.

## Eingabe

Der JSON-Body enthält den ursprünglichen `intent`, die Profil-ID `fromId`
eines Empfängers und das Ergebnis des Eingabeadapters (`original`, optional
`answer`). `original.text` hat 1 bis 4000 Zeichen. Bei Sprache enthält es
das Transkript. Die Audio-URL bleibt im Original.

- Für freie Texte und Transkripte wertet DeepSeek die Antwort im Kontext der
  Frage aus. Eine vorgegebene Entscheidung ist dabei unzulässig. Das Modell
  sieht keine Profil-IDs oder Audio-URLs. Zusammenfassung und Gegenvorschlag
  folgen der Sprache der Ausgangsnachricht.
- Bei Auswahlfragen ordnet der Server die gewählte Nummer der ursprünglichen
  Options-ID zu. Uneindeutige oder bedingte Zusagen sollen als `info` erkennbar bleiben.
- Bei Button, Geste oder visueller Eingabe lässt sich eine explizite Entscheidung
  direkt übernehmen. Für `choice` muss zusätzlich die zugehörige `optionId`
  angegeben werden. Ein Button erfordert eine Entscheidung. Freie Gesten und
  visuelle Eingaben ohne Entscheidung werden anhand ihres Textes ausgewertet.

Der Header `X-Reply-Source` gibt `deepseek` oder `adapter` an. Die Prüfung
von `fromId` im übergebenen Intent ersetzt keine Anmeldung.
Ungültige Eingaben ergeben HTTP 400, mehr als 24.000 Zeichen HTTP 413.
Bei Modellfehler (502), fehlendem Schlüssel oder Anfragelimit (503) oder
Zeitüberschreitung nach 15 Sekunden (504) entsteht keine Antwort.

## Tests

Mit Node.js 24 im Projektverzeichnis ausführen. In einem Worktree kann
`--env-file` auf die lokale `.env.local` im ursprünglichen Checkout zeigen.

```sh
pnpm dlx tsx --env-file=.env.local --test features/reply-intent/reply.test.mjs
pnpm typecheck
pnpm lint
pnpm build
```

Der Lauf braucht `DEEPSEEK_API_KEY` und stellt acht kostenpflichtige
Modellanfragen. Weitere Tests prüfen direkte Eingaben, ungültige Daten
und die Konvertierung ins Datenbankformat ohne Datenbankzugriff.

Die versionierte `.env` ist für öffentliche Werte reserviert. Private API-Keys gehören nur in eine ignorierte Datei wie `.env.local` oder in die Prozessumgebung.
