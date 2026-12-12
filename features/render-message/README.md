# Personalisierte Nachrichten (#32 und #33)

`route.ts` exportiert den serverseitigen Handler `POST(request: Request)`.
`feature.ts` meldet ihn bei der Core-Registry (#18) unter `POST /api/f/render-message` an.
Ohne diese Registry lässt sich die lokale Vergleichsansicht unabhängig starten. Im JSON-Body stehen
`intent: Intent`, `profile: Profile` und optional `situation: Situation`.
Die separate Situation überschreibt für diese Ansicht den Profilstatus.

Die Antwort entspricht `Rendering` aus `@/core/contract`. Bei einem Ausfall
oder einer unbrauchbaren Modellantwort liefert der Handler das Original mit
`isFallback: true` und der Sprache des Originals. Die Oberfläche sollte diesen
Fall sichtbar kennzeichnen. Ungültige Eingaben liefern HTTP 400, mehr als
24.000 Zeichen HTTP 413.

## Verhalten

- Meeting und wenig Zeit ergeben eine Kurzform mit Aktionen. Ansonsten hat
  ein visueller Bedarf Vorrang vor Sprachausgabe. Im Auto oder bei bevorzugtem
  Audio entsteht Vorlesetext. Die Audiowiedergabe übernimmt der Voice-Adapter.
- Der Server setzt Empfänger, Ton, IDs und Aktionen. Die Antwortfrist wird
  in der Zeitzone Europe/Vienna formatiert. Das Modell erhält die inhaltlichen
  Felder der Nachricht, aber keine Profil-IDs, Sprachaufnahme oder Voice-ID.
- Der Server prüft Zahlen und Uhrzeiten. Fehlt im sonst zahlenfreien Text eine
  einzige Uhrzeit aus einem eindeutigen Zeitfeld, wird sie ergänzt. Widersprüche
  führen zum Original. Bei Deutsch und Englisch prüft er zusätzlich typische
  Verneinungen, Absagen, Wochentage und Raumnummern. Diese Regeln können weder
  beliebige Ortsnamen noch alle Bedeutungsverschiebungen zuverlässig erkennen.
- Übersetzte Optionen kommen als Schlüssel-Wert-Paare zurück. Die IDs für
  Antworten stammen aus dem Intent, unabhängig von der Reihenfolge im JSON.
- Gleichartige Anfragen teilen sich pro Serverprozess dieselbe Generierung.
  Bis zu 64 Ergebnisse sind für 60 Sekunden wiederverwendbar. Fehler werden
  nicht gespeichert. Der Cache ist kein dauerhaftes Datenarchiv.

## Lokale Vergleichsansicht

Im Projektverzeichnis mit Node 24 und pnpm starten. Der Pfad zur lokalen
`.env.local` kann auch auf das ursprüngliche Checkout zeigen.

```sh
pnpm dlx tsx --env-file=.env.local features/render-message/preview.mjs
```

[Vergleich öffnen](http://127.0.0.1:3233). Die sieben Szenarien enthalten
nur Eingaben und Prüfziele. Jeder Klick auf den Live-Test startet für das
Meeting vier neue DeepSeek-Anfragen, sonst eine. Die Vorschau umgeht den
Cache und benötigt `DEEPSEEK_API_KEY`. Beim Neuladen verschwinden die
Ergebnisse. Die Ansicht kennzeichnet einen Rückgriff auf das Original
als Fallback. Für die Beispiele nur Demo-Daten verwenden.

Die Ansicht nutzt die drei Core-Beispielprofile und zeigt das Autoprofil
zusätzlich im Meeting. Das Intent-JSON ist editierbar. Die Antwortbuttons
prüfen nur die jeweilige Aktion und senden keine Antworten.

## Automatische Tests

```sh
pnpm dlx tsx --env-file=.env.local --test features/render-message/route.test.mjs features/render-message/live.test.mjs
pnpm typecheck
pnpm lint
pnpm build
```

Die zehn Modelltests verbrauchen API-Guthaben. Ein fehlender Schlüssel oder
ein Fallback lässt den Live-Test fehlschlagen. Die übrigen Tests prüfen
lokal die Eingabevalidierung und die Pfade der API.

Die versionierte `.env` ist für öffentliche Werte reserviert. Private API-Keys gehören nur in eine ignorierte Datei wie `.env.local` oder in die Prozessumgebung.
