import { POST } from "./route";
import { IntentStage } from "./IntentStage";

export const feature = {
  id: "intent-extract",
  title: "Absicht erkennen",
  // Intent-Karte (#26) auf /stage: zuletzt gesendete Absicht, live.
  StagePanel: IntentStage,
  api: {
    POST(request: Request, { path }: { path: string[] }) {
      if (path.length) return Response.json({ error: "Unbekannter Pfad." }, { status: 404 });
      return POST(request);
    },
  },
};

export default feature;
