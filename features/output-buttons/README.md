# Kurzform + Aktionsbuttons (#35)

Für Situationen ohne Zeit (Meeting, beschäftigt): eine Zeile und daneben [Ja] [Nein] bzw. die Optionen. Ein Tipp sendet die Antwort.

## Verhalten

- **Auswahl (`score`):** Situation `meeting` oder `busy` → 12, schlägt damit jede andere Ausgabe. Sonst 0.
- **Text (`render`):** von render-message (#32), das in diesen Situationen bereits die Einzeiler-Form liefert. Nicht erreichbar → Thema · Fakten aus dem Intent, sichtbar als „nicht übersetzt“ markiert.
- **Antwort:** Button → reply-intent (#38) mit expliziter Entscheidung, kein Modellaufruf, dann `createReply`. Optimistisch mit Spinner im gewählten Button. Nach Erfolg wird die Zeile zum Chip „Ja · Gesendet“. Bei Fehler wird die Auswahl zurückgenommen und eine Meldung angezeigt.
- **Info-Nachrichten** ohne Aktionen zeigen einen Chip „Zur Info“.
- UI aus `@/design/ui` (Button, Chip, Skeleton, Icon), Original über original-view (#37).

## Prüfen

Profil mit Situation „Meeting“ öffnen (`/r/<profil>`) → eine Zeile + [Ja] [Nein]. Auf „Ja“ tippen → Chip „Ja · Gesendet“, Antwort erscheint in der Sender-Inbox.
