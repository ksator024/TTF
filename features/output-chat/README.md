# Chat-Ausgabe (#34)

Ausführliche Nachricht als Chat-Bubble in der Sprache des Empfängers, mit Antwortfeld (tippen oder 🎤 sprechen).

`feature.ts` meldet bei der Core-Registry (#18) den `OutputAdapter` `output-chat` und die Anzeige `ChatView` an.

## Verhalten

- **Auswahl (`score`):** Chat geht immer und ist deshalb der Rückfall für alle Profile. Profile mit `text` an erster Stelle bekommen 5, mit `text` irgendwo 2, sonst 1. Im Meeting, bei wenig Zeit und im Auto nur 1, weil Kurzform bzw. Vorlesen besser passen.
- **Text (`render`):** kommt von render-message (#32) über dessen Handler, direkt auf dem Server. Ist render-message nicht erreichbar, zeigt der Chat das Original und markiert es sichtbar als „nicht übersetzt“. Dasselbe gilt, wenn render-message selbst `isFallback` liefert.
- **Anzeige:** Absender, Zeit, Text, alle Kontext-Details (Ort, Zeit …), Antwortfrist und Ton. Beschriftungen auf Deutsch oder Englisch je nach Profilsprache.
- **Original:** Button „Original“ aus original-view (#37) unter der Bubble: Originalsatz, Übersetzung, Audio.
- **Antworten:**
  - Aktions-Buttons aus dem Rendering (z. B. Yes/No) gehen direkt als Entscheidung an reply-intent (#38). Kein Modellaufruf.
  - Freitext oder Sprache (`SpeechInputField` aus input-speech) wertet reply-intent mit DeepSeek aus.
  - Die fertige `ReplyIntent` wird mit `createReply` gespeichert und erscheint als eigene Bubble. Die Sender-Inbox sieht sie live.
  - Scheitert das Senden, bleibt der Text im Feld und eine Meldung erscheint.

## Prüfen

```sh
pnpm typecheck
pnpm lint
pnpm build
```

Getestet mit der Registry aus #46 in einer Wegwerf-Kopie, lokaler Datenmodus, ohne API-Keys:

- Darstellung mit Original-Fallback und Details ✅
- Antwort per Button gespeichert und als Bubble angezeigt ✅
- Freitext ohne DeepSeek-Key ergibt eine Meldung, der Text bleibt erhalten ✅

Mit `DEEPSEEK_API_KEY` noch offen: englische Übersetzung durch render-message und Auswertung von „can't, Friday?“ als Gegenvorschlag.
