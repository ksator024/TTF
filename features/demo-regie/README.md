# demo-regie

Beamer-Seite **`/demo`** für die Jury-Demo: eine Seite, zwei echte Messenger nebeneinander.

- **Fabio** (Hauptperson, groß links, `/app?als=m-fabio`): empfängt alles auf Deutsch und bedient live
  (Memo hören, Ja tippen, 👍 in die Laptop-Kamera). Tippt er im Eingabefeld beliebige Tasten, erscheint Zeile für
  Zeile der vorbereitete Text aus `FABIO_LINES` (3 Zeichen pro Taste, Enter vervollständigt und sendet).
- **Franz** (rechts, `/app?als=m-franz`): Absender, wie ein Mensch simuliert. Nach dem Banner bei Fabio wartet er ein
  paar Sekunden, tippt die englische Nachricht (`DEFAULT_SCRIPT`) mit wechselndem Tempo, Pausen und einem
  korrigierten Tippfehler und sendet. Memos klingen in Franz' Stimme.
- **Szenenwechsel:** Auto → weiter, wenn das Memo bei Fabio fertig ist. Meeting → weiter, sobald Fabio geantwortet
  hat. Jeweils 3 s später wird Fabio auf die nächste Situation gesetzt (Banner im Messenger). Nach Sport geht es
  nicht automatisch weiter.
- **Schluss-Slide:** Knopf „▶ Slide“ oben oder Presenter-Taste PageDown (nach Sport) blendet die Slide ein,
  PageUp/Escape/Klick blendet sie aus. Bild: `public/demo-slide.png` ablegen oder `?slide=<url>`; fehlt es, kommt
  ein Platzhalter.
- **Kopfzeile:** Szenen anklicken = live umschalten. „Autopilot an/aus“ (Franz + Szenenwechsel).
  „Probe: Fabio antwortet selbst“ zum Proben ohne Person.
- **Start:** „▶ Demo starten“ legt fehlende Profile an bzw. setzt die Rollen (Franz EN mit Klon-Stimme, Fabio DE,
  Bedarf Text), setzt Fabio auf Schreibtisch, öffnet in beiden Rahmen den Chat und startet Szene 1.
- Optionen: `/demo?von=<absender>&an=<empfänger>&stimme=<voiceId>&franz=0.8&slide=<url>`.
- Steuert die Messenger nur von außen (gleiche Origin), ändert nichts an anderen Features.
