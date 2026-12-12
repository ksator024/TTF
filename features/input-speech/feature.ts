import { handleTranscribeRequest } from "./server/stt";

// Wird von der Core-Registry (#18) automatisch gefunden → POST /api/f/input-speech
export const feature = {
  id: "input-speech",
  title: "Spracheingabe",
  api: {
    POST(request: Request, { path }: { path: string[] }) {
      if (path.length) return Response.json({ error: "Unbekannter Pfad." }, { status: 404 });
      return handleTranscribeRequest(request);
    },
  },
};

export default feature;
