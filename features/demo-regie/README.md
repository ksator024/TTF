# demo-regie

Beamer-Seite **`/demo`** für die Jury-Demo: eine Seite, zwei echte Messenger nebeneinander.

- **Fabio** (Hauptperson, groß links, `/app?als=m-fabio`): empfängt alles auf Englisch und bedient live
  (Memo hören, Ja tippen, 👍 in die Laptop-Kamera). Tippt er im Eingabefeld beliebige Tasten, erscheint Zeile für
  Zeile der vorbereitete Text aus `FABIO_LINES` (3 Zeichen pro Taste, Enter vervollständigt und sendet).
- **Franz** (rechts, `/app?als=m-franz`): Absender, wie ein Mensch simuliert. Nach dem Banner bei Fabio wartet er ein
  paar Sekunden, fügt die deutsche Nachricht (`DEFAULT_SCRIPT`) auf einmal ein und sendet kurz danach. Memos klingen in Franz' Stimme.
- **Szenenwechsel:** Car (Auto) → weiter, wenn das Memo bei Fabio fertig ist. Meeting → weiter, sobald Fabio geantwortet
  hat. Jeweils 3 s später wird Fabio auf die nächste Situation gesetzt (Banner im Messenger). Nach Workout (Sport) geht es
  nicht automatisch weiter.
- **Schluss-Slide + QR:** Knopf „Slide“ oben oder Presenter vor (PageDown/Pfeil rechts/unten, nach Workout) blendet
  die Slide ein, nochmal vor (oder Klick) zeigt den QR-Code auf https://meant-two.vercel.app. Zurück (PageUp/Pfeil
  links/oben) geht einen Schritt zurück, Escape blendet alles aus. Bild: `public/demo-slide.png` oder `?slide=<url>`;
  fehlt es, kommt ein Platzhalter. QR-Pfad vorberechnet in `qr.ts`.
- **Kopfzeile:** Szenen anklicken = live umschalten. „Autopilot an/aus“ (Franz + Szenenwechsel).
  „Probe: Fabio antwortet selbst“ zum Proben ohne Person.
- **Beim Laden:** legt fehlende Profile an, setzt Rollen und Franz' Klon-Stimme (Franz DE, Fabio EN, Bedarf Text),
  **löscht den alten 1:1-Chat Franz↔Fabio** (`clear.ts`, Antworten per Cascade) und öffnet in beiden Rahmen direkt den Chat.
- **Start:** „Demo starten“ gibt den Ton frei und startet Szene 1. Neuer Durchlauf = Seite neu laden.
- Optionen: `/demo?von=<absender>&an=<empfänger>&stimme=<voiceId>&franz=0.8&slide=<url>`.
- Steuert die Messenger nur von außen (gleiche Origin), ändert nichts an anderen Features.
- **Sprache:** Die Oberfläche von /demo ist Englisch; nur Franz' Nachrichten sind Deutsch. Die Selektoren auf den Messenger (`Neuer Chat`, `Nachricht`, `Senden`, `Anhalten`) bleiben deutsch, weil der Messenger sie so rendert.
- **Pitch vor der Demo:** /demo startet mit den 5 Pitch-Slides (`pitch/1–5.png`, aus meant-pitch.pptx). Vor/zurück mit
  Pfeilen oder Presenter, Klick = vor, Escape blendet aus. Nach der letzten Slide kommt die Demo; Pfeil zurück vor dem
  Start holt die letzte Pitch-Slide wieder.
