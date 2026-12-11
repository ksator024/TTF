# Workflow am Hackathon

Grundprinzip: Menschen schreiben Issues und testen. Git, PRs und Board erledigen Slash-Commands und CI.

Drei Schichten:

1. **Kontext** liegt im Repo, nicht in Köpfen → Agents lesen ihn beim Start
2. **Hart:** wenige Regeln, die GitHub erzwingt → nie abweichen
3. **Defaults:** alles andere → abweichen erlaubt, mit einer Zeile in `DECISIONS.md`

## Kontext-Dateien

| Datei | Inhalt | Schreibt |
|---|---|---|
| `CLAUDE.md` / `AGENTS.md` | Einstieg für Claude bzw. Codex: harte Regeln + Verweise auf die Dateien unten | A |
| `WORKFLOW.md` | dieser Prozess | alle (per PR) |
| `SPEC.md` | Was wir bauen: Ziel, Happy Path, Feature-Liste mit „fertig, wenn“ | A |
| `DECISIONS.md` | Eine Zeile pro Entscheidung/Abweichung: `Datum | Entscheidung | Grund | Wer` | alle |
| `STATUS.md` | Fortschritt pro Feature, Demo-Stand, Blocker | nur A (`/status`) |
| `docs/spikes/<name>.md` | Ergebnis von Recherchen | Owner des Spikes |

Status steht nur im Board und in `STATUS.md`, nie in `SPEC.md`.

## Hart (nie abweichen)

- **`main` nur per PR**, grüne CI Pflicht, nur Squash-Merge, Auto-Merge an, kein Force-Push, kein Direkt-Push – auch nicht für Menschen
- **Nie ohne Mensch** – Agents tun das nie selbstständig, sondern fragen die Person, die die Session steuert:
  - Dateien, Branches, Issues oder Daten löschen
  - Force-Push, Rulesets oder CI-Workflows ändern
  - Secrets, `.env` oder API-Keys anlegen, ändern oder committen
  - Bezahlte APIs in Schleifen oder Massen aufrufen (Credit-Limit pro Key setzen)
  - Neue kostenpflichtige Dienste oder Accounts anlegen
- **Core nur A:** gemeinsame Typen, Root-Config, CI, Router/Registry, Feature-Flag-Mechanismus
- **Design-System nur B:** Design-Tokens, Basis-Komponenten

## Rollen

Fest sind nur A (Integration) und B (UI/UX). Sonst gibt es **keine Zuteilung: wer es macht, macht es** – jede Person nimmt sich freie Karten selbst vom Board. Funktioniert mit beliebig vielen Personen.

| | Tool | Fest | Flexibel |
|---|---|---|---|
| A | Claude Max | **Integrator:** alles läuft hier zusammen. Features schneiden, Core, CI, `STATUS.md`, Entscheidungen bei Konflikten | eigene Features |
| B | Claude Ultra | **UI/UX:** zu Beginn Branding (Logo, Farben, Fonts, Tokens), Design-System, Design-Pass über alle Features | UI-lastige Features |
| C | ChatGPT Pro (Codex) | Second-Opinion-Review | Features |
| D | Claude Pro | QA (Happy Path von Hand auf der deployten Version), Demo, Pitch (Lovable/fonio/Granola) | kleine Features |
| E | offen | – | Features |

## Features & Ownership

- **Feature** = Vertical Slice (UI + API + Vertrag) in `features/<name>/` – in jeder App dieselbe Konvention, egal welcher Stack
- **Owner** = wer das Issue per `/task` nimmt (wird automatisch Assignee). Eine Person pro Feature, solange sie daran arbeitet.
- **Ausnahmen:** Karten mit Label `core` macht A, Karten mit Label `design` macht B
- **Größe flexibel:** kleines Feature = 1 Issue · großes = Eltern-Issue + Sub-Issues à ~45 min
- **Vertrag** eines Features (Typen/Schnittstellen) gehört dem Owner; gemeinsame Typen sind Core (A)
- **Feature-Ordner und globale Dateien:** Router, Navigation, API-Registrierung binden `features/*` automatisch ein (Auto-Discovery, baut A beim Kickoff) → ein Feature fasst nie globale Dateien an
- **Fremdes Feature, Core oder Design-System ändern nötig** → Issue an den Owner (bzw. A/B), nicht selbst ändern
- **Design-Pass:** B ändert fremde Feature-UI nur per Issue mit Label `design`, und erst wenn das Feature gemerged ist und der Owner nicht mehr daran arbeitet
- **Dependencies:** im eigenen PR erlaubt. Lockfile-Konflikt beim Rebase → `/ttf-ship` erzeugt das Lockfile per `pnpm install` neu. Große Libraries (Framework, State, DB) vorher kurz mit A abstimmen.

## Kickoff (erste ~45 min)

1. Alle lesen die Aufgabe, 10 min Brainstorm
2. A startet `/kickoff <startidee>`: Agent diskutiert die Idee mit A, schlägt Happy Path, Stack und Feature-Schnitt vor → nach OK schreibt er `SPEC.md` + `DECISIONS.md`, legt Labels, Feld-Optionen „Feature“ und alle Issues an (riskante mit `spike`, die nimmt sich zuerst jemand)
3. Parallel: A baut das Gerüst (Auto-Discovery, Feature-Flags, die Scripts `typecheck`/`build`/`lint`, Deploy), B startet mit Branding
4. Alle nehmen sich Karten; ein Feature ist größer als gedacht → `/split <nr>` (Sub-Issues à ~45 min)

## Ablauf einer Aufgabe

```
Board → /task <nr> → Agent arbeitet → in Vorschau testen → /ttf-ship → CI → Auto-Merge → Karte auf Done
```

1. Board → Spalte Todo → freie Karte nehmen (ohne Assignee; `core` nur A, `design` nur B; `spike` zuerst)
2. **Neue Session mit eigenem Worktree** → `/task 13` (du wirst Assignee, Branch `<person>/13-kurzname`, Karte → In Progress). Karte schon vergeben → `/task` stoppt.
3. Agent arbeitet nur im eigenen Feature, du beantwortest Rückfragen
4. In der Vorschau gegen „fertig, wenn“ testen → passt nicht: dem Agent genau sagen, was falsch ist
5. `typecheck` + `build` lokal grün → `/ttf-ship` (Rebase, Commit, PR mit `Closes #13`, Auto-Merge)
6. CI rot → Agent repariert, erneut `/ttf-ship`

Parallel arbeiten: zweite Session nur mit **eigenem Worktree** (sonst wechselt `/task` den Branch unter der ersten Session weg) und nur für ein anderes Issue.

## Checks

| Check | Wo | Zweck |
|---|---|---|
| `typecheck` | lokal + CI, **Pflicht** | Typen passen zusammen → fängt Vertragsbrüche zwischen Features |
| `build` | lokal + CI, **Pflicht** | App ist deploybar |
| `lint` | nur lokal, nicht blockierend | Stil, offensichtliche Fehler |
| Smoke-Test | vorerst keiner | evtl. ab Halbzeit, spontan entschieden → `DECISIONS.md`. Bis dahin testet D von Hand. |

Jeder Stack muss die Scripts `typecheck`, `build` und `lint` liefern; CI und `/ttf-ship` rufen nur diese Namen auf.

## Issues

- Template mit 2 Feldern: **Ziel** (ein Satz) und **fertig, wenn** (was man sehen/klicken kann, z. B. „Klick auf ★ markiert Eintrag, bleibt nach Reload“ – kein „sieht gut aus“)
- Kein Assignee beim Anlegen – den setzt `/task`. Labels: `feat:<name>`, bei Bedarf `core` (A), `design` (B), `spike`, `bug`, `blocked`, `by-agent`
- Anlegen per `/issue <Beschreibung>` (setzt Template, Labels, Board) oder per Hand

Wer legt was an:

| Art | Wer legt an | Wer macht es |
|---|---|---|
| Bug | alle, sofort (vor allem D) | Owner des Features, falls er noch dran ist – sonst wer will |
| Sub-Issue im eigenen Feature | Owner | Owner |
| Anfrage an Core / Design-System | alle | A (`core`) / B (`design`) |
| Neues Feature | alle, kurz im Sync sagen | wer will; passt es nicht zur `SPEC.md` → A streicht |
| Agent-Issue | Agent nur auf Anweisung oder wenn blockiert | Label `by-agent` |

### Anspruchsvolle Features (`spike`)

Für Features mit unklarem Lösungsweg, die Recherche und Iteration brauchen:

1. Beim Kickoff mit `spike` markieren und **zuerst** starten
2. Sofort Interface + Mock auf `main` mergen → Demo und andere Features sind nicht blockiert, Plan B steht
3. Spike mit Timebox (z. B. 60–90 min) auf Wegwerf-Branch; Ergebnis nach `docs/spikes/<name>.md`
4. Nach der Timebox entscheiden A + Owner → Zeile in `DECISIONS.md`: umsetzen / vereinfacht umsetzen / Mock bleibt
5. Umsetzung in kleinen PRs hinter Feature-Flag; Flag erst an, wenn D getestet hat
6. Status in jedem Sync; zur Halbzeit nicht lauffähig → automatisch Plan B

### Ansatz ändern (während der Arbeit)

Grundregel: Das Issue legt das **Was** fest (Ziel, „fertig, wenn“), nicht das **Wie**. Kein neues Issue nötig.

| Ändert sich … | Tun | Wer muss es wissen |
|---|---|---|
| nur das Wie im eigenen Feature | umsetzen + 1 Kommentarzeile im Issue („Ansatz: X statt Y, weil Z“) | niemand |
| „fertig, wenn“ / Scope | Issue-Text anpassen | kurz A (D testet dagegen) |
| etwas, das andere nutzen (Vertrag, Core, Design-System, anderes Feature) | stoppen, A fragen | A entscheidet → Zeile in `DECISIONS.md` |
| Aufwand deutlich (> ~1 h extra) | A Bescheid geben | A |

- Agent: kleine Änderung → in derselben Session sagen; großer Umbau → erst Issue aktualisieren, dann neue Session mit `/task <nr>` (sauberer Kontext)
- Alter Ansatz fast fertig und funktioniert → erst `/ttf-ship`, Verbesserung danach als Folge-Issue

## Board (GitHub Projects)

- Spalten `Todo | In Progress | Done`, bewegen sich automatisch: Issue angelegt → Todo · `/task` → In Progress · PR gemerged → Done
- Zweite Ansicht **„Features“**: gruppiert nach Projekt-Feld „Feature“ (setzt `/issue`) → A sieht pro Feature, was offen, in Arbeit und fertig ist

## `main` & Merges

- Ruleset: „Branch muss aktuell sein“ ist **aus** – sonst blockieren sich 5 parallele Auto-Merges gegenseitig. Dafür läuft die CI zusätzlich auf jedem Push auf `main`.
- **`main` rot hat höchste Priorität:** A fixt oder reverted sofort (Revert-PR), alle anderen mergen bis dahin nicht
- Jeder Merge deployt automatisch
- `/ttf-ship` stoppt und meldet an A, wenn der PR Dateien außerhalb des eigenen Features ändert (außer Lockfile) oder der Rebase einen Konflikt in fremden Dateien hat

## Abweichen

| Was passiert | Tun |
|---|---|
| Aufgaben ändern sich / Pivot | A passt `SPEC.md` an → schneidet Issues neu |
| Ein Default blockiert | Zeile in `DECISIONS.md`, im Sync sagen, weiter |
| Feature hängt | im Sync melden; jemand anderes übernimmt (Assignee wechseln) oder A streicht → `DECISIONS.md` |
| Demo kaputt | siehe Notfall |

## Notfall

- `/mark-good` (A, D) → Tag `demo-ok` auf den aktuellen `main`, sobald D den Happy Path erfolgreich getestet hat
- `/rollback` (A, D) → **deployt den Tag `demo-ok` erneut** beim Hoster. `main` bleibt unverändert, die Arbeit der anderen geht nicht verloren. Danach Fix per PR oder Revert-PR.
- Es gibt keinen Bypass für Direkt-Push auf `main`.

## Zeitplan (Abgabe = T)

- **Ab T-2h:** keine neuen Features, nur Bugfixes und Polish
- **Ab T-30min:** kein Merge mehr. Demo läuft vom letzten `demo-ok`; Fehler → `/rollback` statt Fix.

## Sync

- Zur vollen Stunde, 2 Minuten: gemerged / hängt / als Nächstes (Spikes: läuft / hängt / Plan B)
- Danach aktualisiert A `STATUS.md` per `/status` (Agent liest Board + Issues, schreibt die Feature-Tabelle neu; A ergänzt Demo-Stand, Blocker, Nächstes) und shippt sie als PR
- `STATUS.md` schreibt nur A → keine Merge-Konflikte; alle anderen lesen nur
- Sonst alles über Issues; Bugs nie nur im Chat erwähnen
- D testet laufend die deployte Version → Bugs als Issue (`bug`, Assignee = Feature-Owner)

## Setup pro Laptop

Vorab (durch A): GitHub-Einladung ins Repo (Schreibrechte) und ins Projekt-Board.

- Claude Desktop (Tab „Code") bzw. Codex bei C – **Worktree pro Session** aktivieren
- `setup.cmd` ausführen: prüft/installiert `gh`, Node, `pnpm`, führt `gh auth login` und `pnpm install` aus
- Board im Browser offen
- API-Keys (falls nötig) nur über einen sicheren Kanal (z. B. Bitwarden Send) in die lokale `.env` – nie über Chat, nie ins Repo
- Probe: ein triviales Issue mit `/task` → `/ttf-ship` durchlaufen

## Slash-Commands

| Command | Wer | Macht |
|---|---|---|
| `/kickoff <idee>` | A | Idee im Dialog schärfen → `SPEC.md`, `DECISIONS.md`, Labels, Feld-Optionen, alle Issues, PR |
| `/issue <text>` | alle | Issue nach Template, Labels, Feld „Feature“, Board |
| `/split <nr>` | Owner, A | Issue im Dialog in Sub-Issues à ~45 min teilen, Board |
| `/task <nr>` | alle | Issue lesen, sich als Assignee setzen (vergeben → Stopp), Branch, Karte → In Progress |
| `/ttf-ship` | alle | Rebase (Lockfile-Konflikt → neu erzeugen), `typecheck` + `build`, Commit, PR mit `Closes #nr`, Auto-Merge |
| `/status` | A | `STATUS.md` aus Board + Issues neu erzeugen, PR |
| `/mark-good` | A, D | Tag `demo-ok` setzen |
| `/rollback` | A, D | `demo-ok` erneut deployen |

C (Codex): dieselben Abläufe stehen als Anleitung in `AGENTS.md`.

## Vor dem Hackathon prüfen

- [ ] Worktree pro Session in Claude Desktop und bei Codex funktioniert
- [ ] Merge-Queue im GitHub-Plan verfügbar? (wäre sauberer als „Branch muss aktuell sein“ aus)
- [ ] Hoster festlegen; kann er einen Tag/Commit erneut deployen (für `/rollback`)?
- [ ] Slash-Commands, `setup.cmd`, `CLAUDE.md`, `AGENTS.md`, `SPEC.md`- und `DECISIONS.md`-Vorlage, Issue-Template, Ruleset, Board mit Feld „Feature“
