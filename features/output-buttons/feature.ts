import type { FeatureManifest } from "@/core/registry/types";
import { outputButtons } from "./adapter";
import { ButtonsView } from "./ButtonsView";

// Wird von der Core-Registry (#18) automatisch gefunden.
const feature: FeatureManifest = {
  id: "output-buttons",
  title: "Kurzform",
  outputs: [outputButtons],
  OutputView: ButtonsView,
};

export default feature;
