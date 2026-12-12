# inbox · Eingang (System-Chat)

Eingehende Mail oder Anruf-Transkript einfügen → dieselbe Pipeline wie eine normale Nachricht:
`/api/f/intent-extract` (Absicht) → `/api/f/messenger/render` je Empfänger (Form + Sprache des Profils).

- **Standardmäßig aus** (`enabled: false`) – Demo-Pfad bleibt unberührt.
- Öffnen: `/r/<profil>?flags=inbox` → Bereich „📥 Eingang“ unten auf der Seite.
- Eigener Tab: `/r/<profil>?flags=inbox#eingang` (oder Knopf „↗ Eigener Tab“) zeigt nur den Eingang im Vollbild.
- Speichert nichts (kein `createIntent`), ruft nur bestehende APIs auf; ändert keine anderen Features.
- Beispiel per Klick (fiktiv): lange englische Kundenmail zu Lieferverzug an mehrere Empfänger. Ausgabe je Empfänger im Medium seines OutputAdapters (Sprache abspielbar, Karte, Kurzzeile, Nachricht).
