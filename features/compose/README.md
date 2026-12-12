# Absenderansicht (#27)

Die Registry aus #18 lädt `compose` als Rollenpanel. Es benötigt
`intent-extract` für die Vorschau. Die ausgehenden Nachrichten werden
über `@/core/data` an die ausgewählten Profil-IDs adressiert. Im Abschnitt
„Empfangen“ erscheinen die letzten fünf Originaltexte für das aktive
Profil. Personalisierte Ausgaben bleiben Aufgabe der Ausgabeadapter.
Sind lokal noch keine Profile gespeichert, kann das Demo-Team aus dem
Core-Seed senden. Compose legt keine Profile in der gemeinsamen Datenbank an.

## Ablauf

1. Ein oder mehrere andere Profile auswählen und bis zu 4000 Zeichen
   eingeben. Bei aktiviertem `input-speech` und serverseitig gesetztem
   `ELEVENLABS_API_KEY` lässt sich ein leeres Feld per Mikrofon füllen.
   Das Transkript kann vor dem Senden bearbeitet werden.
2. **Vorschau** übergibt den Entwurf an `POST /api/f/intent-extract`.
   Die Aufnahme bleibt bis zum Senden im Browser. Änderungen am Text
   oder an der Auswahl erfordern eine neue Vorschau.
3. **Senden** prüft die Profile erneut und speichert über `createIntent`
   eine Nachricht für alle gewählten Empfänger. Eine vorhandene Aufnahme
   wird erst jetzt über `uploadAudio` gesichert. Schlägt das fehl,
   kann man die Aufnahme unter **Bearbeiten** entfernen.
4. Bei einem Fehler bleiben Text und Auswahl erhalten. Ein erneuter
   Sendeversuch aus derselben Vorschau verwendet die gleiche ID und prüft
   mit `getIntent`, ob die Nachricht bereits gespeichert wurde.

## Tests

Mit Node 24, pnpm und dem privaten DeepSeek-Key in einer ignorierten
`.env.local` ausführen. Die versionierte `.env` bleibt unverändert.

```sh
pnpm dlx tsx --experimental-webstorage --env-file=.env.local --test features/compose/delivery.test.mjs
pnpm typecheck
pnpm lint
pnpm build
```

Der Test verwendet eine kostenpflichtige DeepSeek-Anfrage über #25 und
die Core-Datenfunktionen im lokalen Modus mit prozessinternem Web Storage.
Er prüft ungültige Entwürfe, Abbruch, erneutes Senden, Zustellung an zwei
Profile und den Ausschluss eines dritten. Er schreibt nichts in Supabase.

Im Browser für den lokalen Test vier Tabs derselben Origin mit
`NEXT_PUBLIC_DATA_MODE=local` und vorhandenen Testprofilen verwenden.
Von einem Profil eine Vorschau für zwei der drei anderen anfordern.
Vor dem Bestätigen darf niemand eine Nachricht sehen. Nach einem Doppelklick
auf Senden müssen beide ausgewählten Profile je eine Nachricht mit derselben
ID erhalten. Nach dem Neuladen muss der dritte Eingang weiterhin leer sein.
