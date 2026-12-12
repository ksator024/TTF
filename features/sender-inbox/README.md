# Rückmeldungen für Absender (#39)

`feature.ts` registriert `SenderInbox` als `RolePanel` für die Profilroute
`/r/[profil]` aus #18. Die Komponente benötigt nur das jeweilige `profile`.
Sie liest über `@/core/data` die letzten 50 gesendeten Nachrichten dieses
Profils und die Antworten zur ausgewählten Nachricht. Standardmäßig ist
die neueste Nachricht aktiv. In der Auswahl lassen sich ältere öffnen.

## Verhalten

- Pro Empfänger zählt die jüngste Antwort anhand von `createdAt`. Bei
  identischer Zeit gewinnt der letzte Eintrag aus `listReplies`.
  Unbekannte Empfänger und fremde Nachrichten zählen nicht mit.
- Die Fortschrittsanzeige zählt eingegangene Antworten. Die Überschrift
  trennt Zusagen, Absagen, Gegenvorschläge und sonstige Rückmeldungen.
  Bei einer Abstimmung zählt die ursprüngliche Options-ID. Mitteilungen
  erzeugen keine offenen Stimmen.
- Originaltext, Ton und vorhandene Aufnahme lassen sich pro Antwort öffnen.
  Im Meeting oder bei wenig Zeit ist die Liste eingeklappt. Visuelle Profile
  bekommen größere Schrift, Audioprofile und Fahrende können die Zusammenfassung
  auf Knopfdruck mit der Sprachausgabe des Browsers hören. Verfügbare Stimmen
  hängen vom Gerät ab. Bedienelemente sind deutsch oder englisch.
- Freitext und Gegenvorschläge stammen aus #38 in der Sprache des Intents.
  Das Zählen und Zusammenstellen benötigt keinen weiteren Modellaufruf.
  Ein Wechsel der Profilsprache übersetzt vorhandene Inhalte nicht nachträglich.
- Die Ansicht reagiert auf Änderungen über `onIntent`, `onReply` und
  `onProfile`. Nach einem lokalen Reset, erneuter Verbindung oder Tabwechsel
  lädt sie den Stand neu. Der lokale Modus synchronisiert Tabs derselben
  Origin. Für zwei Geräte braucht es die Supabase-Konfiguration des Projekts.

## Prüfen

Mit Node.js 24 und pnpm im Projektverzeichnis ausführen. Für den Integrationstest
muss #38 vorhanden sein. Liegt es in einem anderen Worktree, kann
`TTF_REPLY_DIR` auf dessen Ordner `features/reply-intent` zeigen.
`--env-file` auf die private, ignorierte Datei mit `DEEPSEEK_API_KEY` setzen.
Die versionierte `.env` ist für öffentliche Werte reserviert.

```sh
pnpm dlx tsx --env-file=.env.local --test features/sender-inbox/live.test.mjs
pnpm typecheck
pnpm lint
pnpm build
```

Der vollständige Testlauf stellt zwei kostenpflichtige DeepSeek-Anfragen
über #38. Die weiteren Fälle prüfen direkt ausgelöste Button-Aktionen und
leere Zustände. Die Tests schreiben nichts in die Datenbank.

Im Browser die Absenderansicht und die Eingabe auf derselben Origin öffnen.
Eine Frage an drei Empfänger schicken, zwei Zusagen und einen Gegenvorschlag
abgeben. Eine Zusage in eine Absage ändern. Die Anzahl der Antwortenden
muss bei drei bleiben und die Anzahl der Zusagen auf eins sinken.
Anschließend neu laden, eine Auswahlfrage senden und zwischen beiden
Nachrichten wechseln.
