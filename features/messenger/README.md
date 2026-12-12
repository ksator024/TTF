# Messenger (#101)

Vollbild-App nach dem freigegebenen Design-Board: Chatliste + Chat (1:1 und Gruppe). Handy: Liste → Chat. Desktop: Liste links, Chat rechts. Hell und dunkel über die Tokens.

- **Einstieg:** `Messenger` aus `./Messenger` (Route kommt aus #102, Core). Profil per `?als=<profil-id>` oder Auswahl „Wer bist du?“ (kein Login, Demo).
- **Senden:** Text oder Sprachnachricht (`input-speech`) → `POST /api/f/intent-extract` → `createIntent`. Fällt intent-extract aus, geht das Original als Fallback-Intent raus (beim Empfänger als „Original“ markiert).
- **Empfangen:** `POST /api/f/messenger/render` wählt wie `/r/[profil]` den besten OutputAdapter (`pickOutput`) und rendert. Die Blase richtet sich nach `adapterId`: `output-buttons` = eine Zeile mit Antworten, `output-voice` = Sprachnachricht (ElevenLabs über den `VoicePlayer`), `output-visual` = Entscheidungskarte, sonst Text. Leiser Hinweis „übersetzt“/„gekürzt“, Antippen zeigt das Original.
- **Antworten:** Buttons → `reply-intent` → `createReply` (optimistisch). Antworten erscheinen als Chat-Nachrichten, live über `onReply`.
- **Nachricht-Info:** Antippen der eigenen Nachricht zeigt „So kam es an“ je Empfänger (Darstellung, Sprache, Text, Antwort).
- **Situation:** Karte oben in der Chatliste → `changeSituation` aus `situation`.
- **Seed „Messe-Team“** (`seed.ts`, Demo-Daten): Lisa (Absenderin, Stimme), Tom (Meeting), Aiko (Japanisch, unterwegs → Sprache), Markus (visuell → Karte). Wird angelegt, wenn die Profile fehlen; bestehende bleiben unverändert.

Kosten: jede neue Darstellung = 1 DeepSeek-Aufruf (Cache Server + localStorage), jedes Abspielen einer Sprachnachricht = 1 ElevenLabs-Aufruf.

## Testen (1 min)

Lokal mit `NEXT_PUBLIC_DATA_MODE=local`, Tabs derselben Origin:
1. `/app?als=m-lisa` → Messe-Team → Nachricht schreiben oder einsprechen.
2. `/app?als=m-tom` → Zeile mit Ja/Nein, „Ja“ tippen.
3. `/app?als=m-aiko` → Sprachnachricht auf Japanisch abspielen.
4. `/app?als=m-markus` → Entscheidungskarte, „Freigeben“ tippen.
5. Bei Lisa: Antworten erscheinen live; eigene Nachricht antippen → „So kam es an“.
