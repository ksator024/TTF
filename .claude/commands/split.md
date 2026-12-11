---
description: Issue im Dialog in Sub-Issues à ~45 min teilen
argument-hint: <issue-nr>
---

Teile Issue #$ARGUMENTS in `ksator024/TTF` in Sub-Issues. Board = GitHub-Projekt „TTF“ von `ksator024`.

1. **Lesen:** `gh issue view $ARGUMENTS --json number,title,body,labels,assignees,state,url` und ggf. vorhandene Sub-Issues (`gh issue view $ARGUMENTS` zeigt sie).
   - Geschlossen → stoppen.
   - Assignee ist jemand anderes als ich (`gh api user --jq .login`) und ich bin nicht A → stoppen: „Gehört <login> – frag ihn/sie.“
   - Ist es selbst schon ein Sub-Issue → nachfragen, ob wirklich weiter verschachtelt werden soll (lieber flach).
2. **Dialog:** Kurz zusammenfassen (Ziel, Fertig wenn) und Schnitt vorschlagen:
   - je Sub-Issue ~45 min, eigenständig mergebar, eigenes **Fertig, wenn** (sicht-/klickbar)
   - erstes Sub-Issue = Interface/Vertrag + Mock, damit Andere nicht warten
   - Abhängigkeiten markieren („nach #…“), möglichst parallel nehmbar
   - Riskantes als eigenes Sub-Issue mit `spike`
   Tabelle `Titel | Ziel | Fertig, wenn | nach`. Unklarheiten gesammelt fragen, iterieren bis „passt“.
3. **Wer macht was:** fragen – Sub-Issues frei lassen (andere dürfen nehmen) oder ich behalte sie (dann Assignee = ich).
4. **Anlegen:** Labels vom Eltern-Issue übernehmen (`feat:<name>`, ggf. `core`/`design`), Body wie in `issue.md`, Abhängigkeit als Zeile `Nach: #<nr>` am Ende.
   `gh issue create --title "<titel>" --label "<labels>" --body "<body>" --parent $ARGUMENTS`
   (gh zu alt für `--parent` → `gh issue edit $ARGUMENTS --add-sub-issue <nr>`; sonst GraphQL `addSubIssue`, siehe `kickoff.md`)
5. **Board:** je Sub-Issue `gh project item-add <num> --owner ksator024 --url <url> --format json --jq .id` → Feld „Feature“ wie beim Eltern-Issue setzen (`gh project field-list` / `gh project item-edit`, siehe `issue.md`). Behalte ich sie → Status „In Progress“ nur für das, woran ich jetzt arbeite.
6. **Eltern-Issue:** Kommentar `Aufgeteilt in #a, #b, #c`. Eltern bleibt offen; es wird geschlossen, wenn alle Sub-Issues zu sind (letzter PR: zusätzlich `Closes #$ARGUMENTS`).
7. **Laufende Arbeit:** Bin ich gerade auf dem Branch des Eltern-Issues (`<login>/$ARGUMENTS-…`), würde `/ttf-ship` das Eltern-Issue schließen. Deshalb: klären, welches Sub-Issue der aktuelle Stand abdeckt, mich dort als Assignee setzen und den Branch umbenennen: `git branch -m <login>/<sub-nr>-<kurzname>` (schon gepusht → nach dem Umbenennen `git push -u origin HEAD`; den alten Remote-Branch nicht selbst löschen, nur dem Menschen nennen). Übrige Sub-Issues → jeweils `/task <nr>` in eigener Session.
8. **Melden:** Tabelle `Issue | Titel | Assignee | nach`.
