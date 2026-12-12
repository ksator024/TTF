# demo-regie

Beamer-Seite **`/demo`** für die Jury-Demo: eine Seite, zwei echte Messenger nebeneinander.

- **Links Fabio** (`/app?als=m-fabio` im Rahmen): tippt auf der echten Tastatur, jeder Tastendruck schreibt aber
  3 Zeichen des vorbereiteten Texts (`script.ts`), Enter vervollständigt und sendet. Mikro geht wie immer.
- **Rechts Franz** (`/app?als=m-franz`): Autopilot. Auto: Sprachmemo spielt, danach weiter. Meeting/Sport: nach 3 s
  tippt der Autopilot „Ja“ in Zeile bzw. Karte. Ist die Antwort da, schaltet die Seite Franz nach 3 s in die nächste
  Situation (Banner kommt im Messenger). Nach Sport: „Normal · Jury“, Autopilot pausiert.
- **Kopfzeile:** Szenen anklicken = live umschalten. „Autopilot an/aus“.
- **Start:** „▶ Demo starten“ legt fehlende Profile an (Fabio EN mit Klon-Stimme, Franz DE), setzt Franz auf
  Schreibtisch, öffnet in beiden Rahmen den Chat und startet Szene 1. Der Klick gibt auch den Ton frei.
- Andere Profile: `/demo?von=<id>&an=<id>`.
- Steuert die Messenger nur von außen (gleiche Origin), ändert nichts an anderen Features.
