import { defineFeature } from "@/core/registry/types";

// Meldet das Feature an (Feature-Flag `input-gesture`). Der InputAdapter liegt in input.ts (Client),
// die Oberfläche in GestureReply.tsx. Aus: `?flags=input-gesture:off`.
export default defineFeature({
  id: "input-gesture",
  title: "Antwort per Geste",
});
