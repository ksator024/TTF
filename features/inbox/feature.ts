import { defineFeature } from "@/core/registry/types";
import { InboxPanel } from "./InboxPanel";

// Eingang: eingehende Mail / Anruf-Transkript einfügen → dieselbe Pipeline wie eine Nachricht
// (intent-extract → messenger/render je Profil). Speichert nichts, schreibt in keine Tabelle.
// Standardmäßig AUS, damit der Demo-Pfad unberührt bleibt. Einschalten: /r/<profil>?flags=inbox
export default defineFeature({
  id: "inbox",
  title: "Eingang",
  enabled: false,
  RolePanel: InboxPanel,
});
