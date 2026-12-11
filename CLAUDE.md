# TTF – Regeln für Agents

Hart (nie abweichen):
- `main` nur per PR: grüne CI, Squash-Merge, Auto-Merge. Kein Direkt-Push, kein Force-Push.
- Nie ohne Mensch: löschen (Dateien, Branches, Issues, Daten) · Force-Push, Rulesets, CI-Workflows ändern · Secrets/`.env`/API-Keys anlegen, ändern, committen · bezahlte APIs in Schleifen/Massen · neue kostenpflichtige Dienste/Accounts.
- Core (gemeinsame Typen, Root-Config, CI, Router/Registry, Feature-Flags) nur A · Design-System (Tokens, Basis-Komponenten) nur B.
- Nur im eigenen Feature-Ordner `features/<name>/` arbeiten. Fremdes Feature/Core/Design nötig → Issue anlegen, nicht selbst ändern.
- Konflikt mit einer Regel oder unklar → stoppen und den Menschen fragen.

Lesen: `WORKFLOW.md` (Prozess) · `SPEC.md` (was wir bauen) · `DECISIONS.md` (Entscheidungen/Abweichungen).
Abläufe: `/kickoff` (A), `/issue`, `/split <nr>`, `/task <nr>`, `/ttf-ship`, `/status`, `/mark-good`, `/rollback` (`.claude/commands/`).
Checks vor `/ttf-ship`: `pnpm typecheck` + `pnpm build` grün.
