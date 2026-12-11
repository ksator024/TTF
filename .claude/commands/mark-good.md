---
description: Tag demo-ok auf aktuellen origin/main setzen (A, D)
---

Setze den Tag `demo-ok` auf den aktuellen `origin/main` von `ksator024/TTF`. Nur nachdem D den Happy Path auf der deployten Version erfolgreich getestet hat.

1. `git fetch origin --tags`
2. Commit zeigen: `git log -1 --format="%h %s (%cr)" origin/main` – und den Menschen fragen, ob genau dieser Stand getestet wurde.
3. Existiert `demo-ok` schon (`git rev-parse -q --verify refs/tags/demo-ok`):
   - alten Commit zeigen, **nach OK**: `git tag -f demo-ok origin/main` · `git push -f origin refs/tags/demo-ok`
   - `-f` ist **nur** für diesen Tag erlaubt, nie für Branches.
   Sonst: `git tag demo-ok origin/main` · `git push origin refs/tags/demo-ok`
4. Melden: Tag zeigt auf `<hash> <message>`. Erinnerung an A: Zeile „Letztes `demo-ok`“ in `STATUS.md` beim nächsten `/status` ergänzen.
