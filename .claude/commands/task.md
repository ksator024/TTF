---
description: Issue übernehmen – Assignee, Branch, Board → In Progress
argument-hint: <issue-nr>
---

Übernimm Issue #$ARGUMENTS. Repo `ksator024/TTF`, Board = GitHub-Projekt mit Titel „TTF“ von `ksator024`.

1. **Issue lesen:** `gh issue view $ARGUMENTS --json number,title,body,labels,assignees,state,url`
   - Geschlossen → stoppen und melden.
   - Hat schon einen Assignee, der nicht ich bin (`gh api user --jq .login`) → **stoppen**: „Karte ist vergeben an …“. Nichts ändern.
   - Label `core` und ich bin nicht A, bzw. Label `design` und ich bin nicht B → nachfragen, bevor du weitermachst.
2. **Assignee:** `gh issue edit $ARGUMENTS --add-assignee @me`
3. **Branch** (Arbeitsbaum muss sauber sein, sonst nachfragen):
   - `git fetch origin`
   - `git switch -c <login>/$ARGUMENTS-<kurzname> origin/main` – `<login>` klein geschrieben, `<kurzname>` 2–4 Wörter aus dem Titel, kebab-case, ASCII.
   - Branch existiert schon → nachfragen, ob er weiterverwendet werden soll.
4. **Board → In Progress:**
   - Projektnummer: `gh project list --owner ksator024 --format json` → Eintrag mit Titel „TTF“
   - Projekt-ID: `gh project view <num> --owner ksator024 --format json --jq .id`
   - Item-ID: `gh project item-list <num> --owner ksator024 --format json --limit 500` → Item mit `content.number == $ARGUMENTS`. Fehlt es → `gh project item-add <num> --owner ksator024 --url <issue-url> --format json --jq .id`
   - Feld „Status“ und Option „In Progress“: `gh project field-list <num> --owner ksator024 --format json`
   - `gh project item-edit --id <item-id> --project-id <projekt-id> --field-id <status-feld-id> --single-select-option-id <in-progress-id>`
   - Scheitert das (z. B. Scope `project` fehlt) → dem Menschen sagen: `gh auth refresh -s project` ausführen; restliche Schritte trotzdem fertig machen.
5. **Zusammenfassen** (kurz): Ziel, „Fertig, wenn“, Feature-Ordner `features/<name>/` (aus Label `feat:<name>`), Branch. Danach auf Anweisungen des Menschen warten bzw. mit der Umsetzung beginnen, wenn er das schon gesagt hat.

Ab jetzt nur in `features/<name>/` arbeiten (Ausnahme: Label `core` → A, `design` → B). Regeln: `CLAUDE.md`.
