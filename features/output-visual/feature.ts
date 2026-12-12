import type { FeatureManifest } from "@/core/registry/types";
import { outputVisual } from "./adapter";
import { VisualCard } from "./VisualCard";

// Wird von der Core-Registry (#18) automatisch gefunden.
const feature: FeatureManifest = {
  id: "output-visual",
  title: "Visuelle Karte",
  outputs: [outputVisual],
  OutputView: VisualCard,
};

export default feature;
