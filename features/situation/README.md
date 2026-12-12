# situation (#30)

Situations-Chip + Seed „Demo-Team“. Eigener Ordner statt `features/profiles`, damit #29 (Profil anlegen) parallel arbeiten kann.

- **`/r/<profil>`:** Panel „Meine Situation“ mit Chips Schreibtisch · Auto · Meeting · Wenig Zeit (EN-Profile: englische Labels). Klick → `setSituation` aus `@/core/data`; `LiveRefresh` der Rollen-Route rendert die Nachrichten neu, andere Geräte bekommen die Änderung per Realtime.
  Existiert das Profil noch nicht in der DB (Seed nicht geladen), wird es mit der neuen Situation angelegt.
- **`/stage`:** Panel „Situationen“: alle Teilnehmer mit Chips, live; Knopf **„Seed „Demo-Team“ laden“** legt Anna, Ben, Carla, David aus `@/core/mocks` an bzw. setzt sie zurück (inkl. Situation). Eigene Profile bleiben unberührt.
- **Script:** `curl -X POST https://<host>/api/f/situation/seed` (nur mit Supabase; im lokalen Modus den Knopf nutzen).
- Ausschalten: `?flags=situation:off` bzw. `TTF_FLAGS=situation:off`.
