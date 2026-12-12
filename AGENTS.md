# TTF – Regeln für Agents (Codex)

Hart (nie abweichen):
- `main` nur per PR: grüne CI, Squash-Merge, Auto-Merge. Kein Direkt-Push, kein Force-Push.
- Nie ohne Mensch: löschen (Dateien, Branches, Issues, Daten) · Force-Push, Rulesets, CI-Workflows ändern · Secrets/`.env`/API-Keys anlegen, ändern, committen · bezahlte APIs in Schleifen/Massen · neue kostenpflichtige Dienste/Accounts.
- Core (gemeinsame Typen, Root-Config, CI, Router/Registry, Feature-Flags) nur A · Design-System (Tokens, Basis-Komponenten) nur B.
- Nur im eigenen Feature-Ordner `features/<name>/` arbeiten. Fremdes Feature/Core/Design nötig → Issue anlegen, nicht selbst ändern.
- Konflikt mit einer Regel oder unklar → stoppen und den Menschen fragen.

Lesen: `WORKFLOW.md` (Prozess) · `SPEC.md` (was wir bauen) · `DECISIONS.md` (Entscheidungen/Abweichungen).
Checks vor dem Shippen: `pnpm typecheck` + `pnpm build` grün.

## Abläufe

Codex kennt keine Repo-Slash-Commands. Sagt der Mensch einen der Befehle unten, lies die genannte Datei und arbeite sie Schritt für Schritt ab; `$ARGUMENTS` steht für das, was nach dem Befehl kommt.

| Mensch sagt | Datei | Kurz |
|---|---|---|
| `task <nr>` | `.claude/commands/task.md` | Issue lesen; schon vergeben → Stopp; sonst Assignee = ich, Branch `<login>/<nr>-kurzname`, Board → In Progress, Ziel + „fertig, wenn“ zusammenfassen |
| `ttf-ship` | `.claude/commands/ttf-ship.md` | Rebase auf `origin/main` (Lockfile-Konflikt → `pnpm install`; fremde Dateien → Stopp, an A melden), Scope-Check, `typecheck` + `build`, Commit, Push, PR mit `Closes #<nr>`, `gh pr merge --auto --squash` |
| `issue <text>` | `.claude/commands/issue.md` | Issue nach Template (Ziel, Fertig wenn), Labels, Board, Feld „Feature“; kein Assignee |
| `split <nr>` | `.claude/commands/split.md` | Issue im Dialog in Sub-Issues à ~45 min teilen (`--parent`), Board, Kommentar am Eltern-Issue |
| `kickoff <idee>` | `.claude/commands/kickoff.md` | nur A: Idee im Dialog schärfen → SPEC, DECISIONS, Labels, Feld-Optionen, Issues, PR |

**Worktree:** Pro Aufgabe einen eigenen Worktree, z. B. `git worktree add ../TTF-<nr> origin/main` und dort `task <nr>` ausführen – zwei Sessions im selben Ordner wechseln sich sonst den Branch weg.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
