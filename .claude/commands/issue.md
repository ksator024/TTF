---
description: Issue aus Freitext anlegen (Template, Labels, Board, Feld „Feature“)
argument-hint: <beschreibung>
---

Lege aus dieser Beschreibung ein Issue in `ksator024/TTF` an:

$ARGUMENTS

1. **Formulieren:**
   - Titel: kurz, Imperativ
   - **Ziel:** ein Satz
   - **Fertig, wenn:** sicht-/klickbar und prüfbar (kein „sieht gut aus“)
   - Feature `<name>` (kebab-case): aus der Beschreibung bzw. `SPEC.md`; unklar → nachfragen
   - Labels: `feat:<name>` + bei Bedarf `core` (Core-Änderung → A), `design` (Design-System → B), `spike` (unklarer Lösungsweg), `bug`, `blocked`. Legt ein Agent das Issue ohne ausdrückliche Anweisung an (weil blockiert) → zusätzlich `by-agent`.
   - Entwurf kurz zeigen; fehlen Ziel oder „Fertig, wenn“ → nachfragen statt erfinden.
2. **Label `feat:<name>` sicherstellen:** `gh label list --search "feat:<name>"`; fehlt es → `gh label create "feat:<name>" --color 1d76db --description "Feature <name>"`
3. **Anlegen** – **kein** Assignee:
   ```
   gh issue create --title "<titel>" --label "feat:<name>[,…]" --body "### Ziel

   <ziel>

   ### Fertig, wenn

   <fertig-wenn>"
   ```
4. **Board:** Projektnummer per `gh project list --owner ksator024 --format json` (Titel „TTF“). Item: `gh project item-add <num> --owner ksator024 --url <issue-url> --format json --jq .id` (ist es durch *Auto-add* schon drin, liefert das das bestehende Item).
5. **Feld „Feature“:** `gh project field-list <num> --owner ksator024 --format json` → Feld „Feature“, Option `<name>`. Projekt-ID: `gh project view <num> --owner ksator024 --format json --jq .id`.
   `gh project item-edit --id <item-id> --project-id <projekt-id> --field-id <feature-feld-id> --single-select-option-id <option-id>`
   Option fehlt → nicht selbst anlegen, dem Menschen sagen: „A muss Option `<name>` im Feld ‚Feature‘ ergänzen“.
6. **Melden:** Issue-Nummer + Link.
