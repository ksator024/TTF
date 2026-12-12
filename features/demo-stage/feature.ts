import { defineFeature } from "@/core/registry/types";
import { StagePanel } from "./StagePanel";

/**
 * demo-stage (#40): Beamer-Ansicht auf `/stage` – eine Live-Kachel pro Teilnehmer
 * (was kommt bei wem in welcher Form an, wer hat wie geantwortet), Reset, „Ton auf Stage“.
 */
export default defineFeature({
  id: "demo-stage",
  title: "Bühne (Beamer)",
  StagePanel,
});
