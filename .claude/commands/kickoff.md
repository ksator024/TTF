---
description: Kickoff im Dialog – Startidee → SPEC.md, Feature-Issues, Board (nur A)
argument-hint: <startidee>
---

Kickoff für `ksator024/TTF`. Nur A führt das aus (sonst stoppen). Board = GitHub-Projekt „TTF“ von `ksator024`.

Startidee: $ARGUMENTS

Vorher lesen: `WORKFLOW.md` (Rollen, Features, Issues, Spikes, Zeitplan), `SPEC.md`, `DECISIONS.md`. Leere Startidee → danach fragen.

**Grundhaltung:** Du bist Sparringspartner, kein Protokollant. Kurz und direkt, Fragen gesammelt (max. 3–4 pro Runde), bei Entscheidungen 2–3 Optionen + Empfehlung. Hinterfrage Scope gegen die Zeit: lieber ein Happy Path, der in der Demo sicher läuft, als fünf halbe Features. Nichts anlegen, bevor A „passt“ sagt.

## Phase 1 – Idee schärfen (Dialog)

Kläre im Gespräch, bis es für ein Pitch-Slide reicht:
- **Problem & Zielgruppe:** wer hat welches Problem, warum jetzt?
- **Kern-Moment der Demo:** was sieht die Jury in 30 Sekunden, das hängen bleibt?
- **Rahmen:** Abgabezeit `T`, Teamgröße, Vorgaben/Challenge-Kriterien der Jury, externe APIs/Daten (Kosten, Keys, Rate-Limits)
- **Risiken:** was ist technisch unklar? → Kandidaten für `spike`

Bring eigene Ideen ein (Varianten, Abkürzungen, Mock statt echter Integration). Am Ende: Ziel in 1–2 Sätzen zusammenfassen und bestätigen lassen.

## Phase 2 – Happy Path & Stack

- **Happy Path:** 3–6 Schritte, genau das, was in der Demo geklickt wird.
- **Stack:** 2–3 Optionen + Empfehlung (Kriterien: Team kennt ihn, schnell deploybar, liefert `typecheck`/`build`/`lint`, Hoster kann Commit erneut deployen für `/rollback`). Entscheidung von A abwarten.

## Phase 3 – Features schneiden

Feature-Liste als Tabelle zeigen:

| Feature (`feat:<name>`) | Ziel | Fertig, wenn | Größe | Labels |
|---|---|---|---|---|

Regeln:
- Feature = Vertical Slice (UI + API + Vertrag) in `features/<name>/`, Name kebab-case
- **Fertig, wenn:** sicht-/klickbar und prüfbar, kein „sieht gut aus“
- **Größe:** S (≤ 45 min) = 1 Issue · größer → Eltern-Issue + Sub-Issues à ~45 min (gleich mit auflisten)
- Unklarer Lösungsweg → `spike` (wird zuerst genommen; Mock + Interface zuerst auf `main`)
- Zusätzlich immer: Core-Issues für A (Gerüst, Auto-Discovery `features/*`, Feature-Flags, Scripts, Deploy) mit Label `core` · Design-Issues für B (Branding, Tokens, Basis-Komponenten) mit Label `design`
- Jedes Feature hängt am Happy Path; was nicht dran hängt → „später“-Liste, nicht anlegen
- Parallelität prüfen: genug unabhängige Karten für alle, wenig Abhängigkeiten zwischen Features

Iterieren, bis A „passt“ sagt.

## Phase 4 – Anlegen

1. **Branch:** `git fetch origin` · `git switch --no-track -c <login>/kickoff origin/main` (`<login>` = `gh api user --jq .login`, klein)
2. **`SPEC.md`** nach bestehender Vorlage füllen (Ziel, Happy Path, Feature-Tabelle). Nur das Was, kein Status.
3. **`DECISIONS.md`:** je Zeile `| <YYYY-MM-DD> | <Entscheidung> | <Grund> | A |` – mindestens Stack und Hoster.
4. **Labels:** für jedes Feature `gh label list --search "feat:<name>"`; fehlt → `gh label create "feat:<name>" --color 1d76db --description "Feature <name>"`
5. **Feld „Feature“ – Optionen ergänzen** (nur A darf das):
   - Projektnummer: `gh project list --owner ksator024 --format json` → Titel „TTF“ · Projekt-ID: `gh project view <num> --owner ksator024 --format json --jq .id`
   - Feld-ID + bestehende Optionen: `gh project field-list <num> --owner ksator024 --format json` → Feld „Feature“
   - Optionen per GraphQL setzen – **alle bestehenden mit `id` mitschicken** (sonst gehen Zuordnungen verloren), neue ohne `id`:
     `gh api graphql -f query='mutation{updateProjectV2Field(input:{fieldId:"<feld-id>",singleSelectOptions:[{id:"<id>",name:"<alt>",color:GRAY,description:""},{name:"<neu>",color:BLUE,description:""}]}){projectV2Field{... on ProjectV2SingleSelectField{options{id name}}}}}'`
     (in PowerShell die Query in eine Datei schreiben und `gh api graphql -F query=@<datei>` nutzen, falls das Quoting bricht)
   - Ergebnis prüfen: alte Optionen haben noch dieselbe ID.
6. **Issues anlegen** – Reihenfolge: Spikes → Core → Design → Features. **Kein** Assignee. Body wie in `issue.md`:
   `gh issue create --title "<titel>" --label "feat:<name>[,spike|core|design]" --body "### Ziel ... ### Fertig, wenn ..."`
   - Core-/Design-Issues ohne Feature: nur `core` bzw. `design`
   - Sub-Issues: erst Eltern-Issue, dann je Sub-Issue `gh issue create ... --parent <eltern-nr>` (gh zu alt für `--parent` → `gh issue edit <eltern-nr> --add-sub-issue <nr>`; geht auch das nicht → GraphQL `addSubIssue(input:{issueId:"<eltern-node-id>",subIssueId:"<node-id>"})`, Node-ID per `gh issue view <nr> --json id --jq .id`)
7. **Board:** je Issue `gh project item-add <num> --owner ksator024 --url <issue-url> --format json --jq .id` → Feld „Feature“ setzen: `gh project item-edit --id <item-id> --project-id <projekt-id> --field-id <feature-feld-id> --single-select-option-id <option-id>`
8. **Shippen:** `git add SPEC.md DECISIONS.md` · Commit `kickoff: SPEC + Entscheidungen` · `git push -u origin HEAD` · `gh pr create --base main --title "Kickoff: SPEC" --body "<Feature-Liste + Issue-Nummern>"` · `gh pr merge --auto --squash`

## Phase 5 – Melden

Kurz: Ziel, Happy Path, Tabelle `Issue | Titel | Labels` (Spikes zuerst), PR-Link. Hinweis an alle: „Karten vom Board nehmen, `spike` zuerst, `/task <nr>` in neuer Session mit eigenem Worktree.“
