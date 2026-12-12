import { defineFeature } from "@/core/registry/types";
import { handleRender } from "./server/render";
import { handleVoiceCheck } from "./server/voiceCheck";

// Messenger (#101): Vollbild-App unter der Route aus #102. Hier nur die API:
// POST /api/f/messenger/render  { intent, profile, situation? } → Rendering (bester OutputAdapter).
export default defineFeature({
  id: "messenger",
  title: "Messenger",
  api: {
    GET(_request, { path }) {
      if (path.join("/") !== "voice-check") return Response.json({ error: "Unbekannter Pfad." }, { status: 404 });
      return handleVoiceCheck();
    },
    POST(request, { path }) {
      if (path.join("/") !== "render") return Response.json({ error: "Unbekannter Pfad." }, { status: 404 });
      return handleRender(request);
    },
  },
});
