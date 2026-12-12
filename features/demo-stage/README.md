# demo-stage (#40)

Beamer-Ansicht auf `/stage`: eine Live-Kachel pro Teilnehmer, ganz oben und volle Breite.

- **Kachel:** Profil (Sprache, Bedürfnis, Situation live) · Absender sieht das Original · Empfänger sehen,
  wie die Absicht bei ihnen ankommt (gleiche Anfrage an `render-message` wie die Geräte, Medium-Badge,
  Aktionen) · Antwort live (👍 Zusage, Gegenvorschlag …). Situation umschalten → Kachel rendert neu (Punchline).
- **Kopfzeile:** Live-Status (Supabase / lokal / offline) und Rückweg „1/3 zugesagt · … schlägt Fr vor“.
- **Verlauf:** letzte Nachrichten seit dem Reset, antippen zeigt sie in den Kacheln.
- **Reset:** zweimal klicken. Löscht nichts in der Datenbank, sondern merkt sich den Zeitpunkt
  (`localStorage`, alle Tabs) und blendet alles davor aus. „Verlauf zurückholen“ macht es rückgängig.
  Andere Stage-Panels können `getStageResetAt()` / `onStageReset()` aus `./reset` nutzen.
- **Ton auf Stage:** ein Klick schaltet Ton frei (`VoicePlayer` aus output-voice). Danach liest der
  Beamer-Laptop jede neue Sprachausgabe (Empfänger mit Medium „Sprache“) in der Stimme des Absenders vor;
  „▶ nochmal“ spielt sie erneut.
- **Robust:** Supabase nicht erreichbar → Chip „Offline“, kein Absturz; render-message scheitert →
  Kernaussage mit Chip „Fallback“.
