# Absicht aus Text oder Sprache extrahieren (#25)

`route.ts` exportiert den serverseitigen Handler `POST(request: Request)`. Die Einbindung
in den App-Router erfolgt über Core (#17/#18). Es gibt hier keine Datenbankzugriffe.
Das Senden und Speichern des zurückgegebenen `Intent` übernimmt Compose.

## Eingabe

```json
{
  "senderId": "p1",
  "recipientIds": ["p2", "p3"],
  "original": {
    "text": "Passt dir Donnerstag um zehn? Bitte bis 15 Uhr antworten.",
    "medium": "speech",
    "language": "de",
    "audioUrl": "/files/aufnahme.webm"
  }
}
```

Verwende für `original` das Ergebnis `InputResult.original` aus dem Eingabeadapter.
Für Texteingabe genügt auch `{ "text": "Passt Donnerstag?", "senderId": "p1", "recipientIds": ["p2"] }`.
Der Text darf maximal 4000 Zeichen lang sein. Die extrahierte Nachricht geht mit
dem Systemprompt und der aktuellen Referenzzeit an DeepSeek. Audio und Profil-IDs
bleiben außerhalb der Modellanfrage. `DEEPSEEK_API_KEY` muss serverseitig verfügbar sein.

## Ergebnis

Bei Erfolg enthält die Antwort direkt ein `Intent` aus `@/core/contract`.
Der Server setzt IDs und Erstellungszeit. Nur Auswahlfragen haben Optionen.
Die Antwortfrist ist optional und hat bei Angabe einen ISO-Zeitstempel mit Zeitzone.
Für relative Uhrzeiten nutzt der Prompt Europe/Vienna. Tonfall und Frist sind
Interpretationen des Modells. Die Originaleingabe bleibt zum Vergleich erhalten.

Fehlerantworten haben die Form `{ "error": "..." }`. HTTP 400 bedeutet ungültige
Eingabe, 502 einen Modell- oder Übertragungsfehler, 503 fehlende Konfiguration
oder ein erreichtes Anfragelimit und 504 eine Zeitüberschreitung nach 15 Sekunden.
Es gibt keine automatischen Wiederholungen und keine simulierte Erfolgsantwort.

## Lokal prüfen

Im Projektverzeichnis mit Node.js 24 ausführen. Die fünf gültigen Beispiele
gehen jeweils einmal an DeepSeek und verbrauchen Guthaben. Ohne
`DEEPSEEK_API_KEY` bricht der Testlauf ab. Ungültige Eingaben werden lokal
abgewiesen. In einem Worktree kann `--env-file` auf die vorhandene lokale
`.env.local` im ursprünglichen Checkout zeigen.

```sh
pnpm dlx tsx --env-file=.env.local --test features/intent-extract/route.test.mjs
pnpm typecheck
pnpm lint
pnpm build
```

Die versionierte `.env` ist für öffentliche Werte reserviert. Private API-Keys gehören nur in eine ignorierte Datei wie `.env.local` oder in die Prozessumgebung.

## Intent-Karte (#26)

`IntentCard.tsx` zeigt ein `Intent` mit allen Feldern: Thema, Medium des Originals, Absender, Anzahl Empfänger, Art (Ja/Nein, Auswahl, Info), Kernaussage, Optionen, Kontext als Chips mit Icons, Antwortfrist, Ton mit Intensität und das Original über original-view (#37). Ein Fallback-Intent ist sichtbar als Beispiel markiert. Die Hülle stammt aus `@/design/ui`. Compose kann die Karte für die Vorschau importieren.

`IntentStage.tsx` ist das Panel auf `/stage`. Es zeigt die zuletzt gesendete Absicht live und hebt eine neue kurz hervor. Solange es keine gibt oder die Datenschicht nicht antwortet (nach 4 s), erscheint der Mock-Intent mit dem Hinweis „Demo-Daten“.
