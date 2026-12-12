import { handleVoiceRequest } from "./server/tts";

// Wird von der Core-Registry (#18) automatisch gefunden → POST /api/f/output-voice
export const feature = {
  id: "output-voice",
  title: "Sprachausgabe",
  api: {
    POST(request: Request, { path }: { path: string[] }) {
      if (path.length) return Response.json({ error: "Unbekannter Pfad." }, { status: 404 });
      return handleVoiceRequest(request);
    },
  },
};

export default feature;
