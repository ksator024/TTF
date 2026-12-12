import { defineFeature } from "@/core/registry/types";
import { handleRender } from "./server/render";

// Messenger (#101): Vollbild-App unter der Route aus #102. Hier nur die API:
// POST /api/f/messenger/render  { intent, profile, situation? } → Rendering (bester OutputAdapter).
export default defineFeature({
  id: "messenger",
  title: "Messenger",
  api: {
    POST(request, { path }) {
      if (path.join("/") !== "render") return Response.json({ error: "Unbekannter Pfad." }, { status: 404 });
      return handleRender(request);
    },
  },
});
