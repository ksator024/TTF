---
description: STATUS.md aus Board + Issues neu erzeugen und per PR shippen (nur A)
---

Aktualisiere `STATUS.md` in `ksator024/TTF`. Nur A führt das aus.

1. `git fetch origin` · `git switch -c <login>/status-<HHMM> origin/main` (Arbeitsbaum muss sauber sein)
2. **Daten:**
   - `gh issue list --state all --limit 500 --json number,title,state,labels,assignees`
   - Board (Projekt „TTF“ von `ksator024`): `gh project item-list <num> --owner ksator024 --format json --limit 500` → Status pro Issue
3. **Feature-Tabelle** neu schreiben – eine Zeile pro `feat:<name>`:
   - Owner = Assignee(s) der offenen bzw. zuletzt bearbeiteten Issues
   - Status: alles zu → ✅ · etwas In Progress → 🔄 · Label `spike` offen → 🧪 · sonst ⬜. 🅱️ und ❌ nur übernehmen, wenn sie schon in der alten Tabelle oder in `DECISIONS.md` stehen.
   - Issues (zu/gesamt)
   - Notiz: Blocker (Label `blocked`), offene Bugs – kurz
4. Zeile **Stand** auf aktuelle Uhrzeit setzen. **Alles andere** (Demo, Blocker, Als Nächstes, Abgabe) **unverändert** lassen – das ergänzt A selbst. Änderung kurz zeigen und fragen, ob A noch etwas ergänzen will.
5. Commit `status: <HH:MM>` · `git push -u origin HEAD` · `gh pr create --base main --title "Status <HH:MM>" --body "Stunden-Sync"` · `gh pr merge --auto --squash`
