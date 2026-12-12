import { isLocalMode } from "@/core/data";
import { defineFeature } from "@/core/registry/types";
import { seedDemoTeam } from "./seed";
import { SituationPanel } from "./SituationPanel";
import { StageSituations } from "./StageSituations";

/**
 * Situations-Chip (#30): Situation wie einen Status setzen, live auf allen Geräten.
 * Seed „Demo-Team“: Knopf auf `/stage` oder `POST /api/f/situation/seed`.
 */
export default defineFeature({
  id: "situation",
  title: "Situation + Seed",
  RolePanel: SituationPanel,
  StagePanel: StageSituations,
  api: {
    async POST(_req, { path }) {
      if (path.join("/") !== "seed") return Response.json({ error: "Unbekannter Pfad" }, { status: 404 });
      if (isLocalMode()) {
        return Response.json(
          { error: "Lokaler Modus: Daten liegen im Browser – Seed über den Knopf auf /stage laden." },
          { status: 409 },
        );
      }
      try {
        const profiles = await seedDemoTeam();
        return Response.json({ ok: true, profiles: profiles.map((p) => p.id) });
      } catch (e) {
        return Response.json({ error: (e as Error).message }, { status: 500 });
      }
    },
  },
});
