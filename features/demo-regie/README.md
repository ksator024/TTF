# demo-regie

Beamer-Seite **`/demo`** für die Jury-Demo: eine Seite, zwei echte Messenger nebeneinander.

- **Fabio** (Hauptperson, groß links, `/app?als=m-fabio`): empfängt alles auf Deutsch und reagiert selbst
  (Memo hören, Ja tippen, 👍 in die Laptop-Kamera). Spricht und schreibt nie.
- **Franz** (klein rechts, `/app?als=m-franz`): Absender im Autopilot. Pro Szene wartet er, bis Fabios Banner gelesen
  ist, tippt die vorbereitete englische Nachricht (`script.ts`) sichtbar ein und sendet. Memos klingen in Franz' Stimme.
- **Szenenwechsel:** Auto → weiter, wenn das Memo bei Fabio fertig ist. Meeting/Sport → weiter, sobald Fabio
  geantwortet hat. Jeweils 3 s später wird Fabio auf die nächste Situation gesetzt (Banner im Messenger). Zum Schluss
  „Normal · Jury“, Franz tippt nichts mehr.
- **Kopfzeile:** Szenen anklicken = live umschalten. „Autopilot an/aus“. „Fabio antwortet von Hand“ umschalten auf
  „Probe: Fabio antwortet selbst“ zum Proben ohne Person.
- **Start:** „▶ Demo starten“ legt fehlende Profile an bzw. setzt die Rollen (Franz EN mit Klon-Stimme, Fabio DE,
  Bedarf Text), setzt Fabio auf Schreibtisch, öffnet in beiden Rahmen den Chat und startet Szene 1. Der Klick gibt
  auch den Ton in Fabios Rahmen frei.
- Andere Profile/Stimme/Größe: `/demo?von=<absender>&an=<empfänger>&stimme=<voiceId>&franz=0.8` (Franz im Verhältnis zu Fabio, 0.4–1).
- Steuert die Messenger nur von außen (gleiche Origin), ändert nichts an anderen Features.
