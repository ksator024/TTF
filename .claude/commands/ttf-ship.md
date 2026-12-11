---
description: Rebase, Checks, Commit, PR mit Auto-Merge
---

Shippe den aktuellen Branch. Repo `ksator024/TTF`.

1. **Kontext:** Branch muss `<login>/<nr>-<kurzname>` sein (sonst stoppen – nie von `main` shippen). Issue-Nummer `<nr>` aus dem Namen. `gh issue view <nr> --json title,labels` → Feature `<name>` aus Label `feat:<name>`.
2. **Commit** der eigenen Änderungen (falls noch nicht): `git add` nur die relevanten Dateien (nie `.env`, Secrets, Build-Output) · Message: `<kurze Beschreibung> (#<nr>)`.
3. **Rebase:** `git fetch origin` · `git rebase origin/main`
   - Konflikt nur im Lockfile (`pnpm-lock.yaml`) → Lockfile von `origin/main` nehmen (`git checkout --theirs`/`--ours` je nach Seite, im Rebase ist `--ours` = main), `pnpm install`, `git add pnpm-lock.yaml`, `git rebase --continue`.
   - Konflikt in Dateien außerhalb von `features/<name>/` → `git rebase --abort`, **stoppen**, dem Menschen sagen: „an A melden“ (Dateien auflisten).
   - Konflikt in eigenen Dateien → lösen, dem Menschen kurz zeigen.
4. **Scope-Check:** `git diff --name-only origin/main...HEAD`
   - Erlaubt: `features/<name>/**`, `package.json` (nur Dependencies), `pnpm-lock.yaml`.
   - Alles andere → **stoppen**, Dateien auflisten, „an A melden“. Ausnahme: Issue hat Label `core` (A) bzw. `design` (B) → Liste nur zeigen.
5. **Checks lokal:** `pnpm typecheck` und `pnpm build` (nur wenn `package.json` existiert). Rot → reparieren (nur im eigenen Feature), erneut prüfen. Nicht shippen, solange rot.
6. **Push:** `git push -u origin HEAD` (nach Rebase eines schon gepushten Branches: `git push --force-with-lease` – nur auf dem eigenen Branch, nie auf `main`).
7. **PR:** existiert schon einer für den Branch (`gh pr view --json url`) → nur pushen reicht. Sonst:
   `gh pr create --base main --title "<Issue-Titel>" --body "Closes #<nr>"` (+ 1–3 Stichpunkte, was geändert wurde)
8. **Auto-Merge:** `gh pr merge --auto --squash`
9. **Melden:** PR-Link, dass CI läuft. CI später rot → `gh pr checks` ansehen, reparieren, erneut `/ttf-ship`.
