# core (nur A)

- `contract/` – gemeinsamer Vertrag: `Intent`, `ReplyIntent`, `Profile`, `Situation`, `Rendering`, `InputAdapter`, `OutputAdapter`
- `mocks/` – Mock-Daten (Happy Path „Demo-Team“) zum Entwickeln ohne Backend

```ts
import type { Intent, Profile } from "@/core/contract";
import { mockIntent, mockProfile } from "@/core/mocks";
```

Änderung am Vertrag nötig → Issue mit Label `core` an A.
