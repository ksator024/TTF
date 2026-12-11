---
description: Deployment von demo-ok erneut ausliefern (A, D) – main bleibt unverändert
---

> **Platzhalter – Hoster noch nicht entschieden.** A passt diese Datei beim Kickoff an den Hoster an.

Ziel: Den Stand des Tags `demo-ok` beim Hoster erneut als Produktion ausliefern. **`main` nicht anfassen** (kein Revert, kein Reset, kein Push).

Bis zur Anpassung:

1. `git fetch origin --tags` · `git rev-parse demo-ok` → Commit-Hash zeigen. Fehlt der Tag → stoppen: „Noch kein `demo-ok` gesetzt.“
2. Dem Menschen sagen, er soll im Dashboard des Hosters das Deployment dieses Commits wieder als Produktion setzen. Nichts selbst ausführen.

Vorlage für die Anpassung (je nach Hoster, Befehle vor Einsatz prüfen):

- **Vercel:** Deployment zu Commit `<hash>` suchen (`vercel ls`), dann `vercel promote <deployment-url>` bzw. `vercel rollback <deployment-url>`
- **Netlify:** im Dashboard unter *Deploys* das Deployment des Commits → *Publish deploy* (oder per API `restoreSiteDeploy`)
- **Cloudflare Pages:** im Dashboard unter *Deployments* → *Rollback to this deployment*

Danach melden: welcher Commit live ist. Fix anschließend normal per PR oder Revert-PR.
