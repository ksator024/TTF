import { outputVoice } from "./adapter";
import { handleVoiceRequest } from "./server/tts";
import { VoiceView } from "./VoiceView";

// Wird von der Core-Registry (#18) automatisch gefunden → POST /api/f/output-voice
export const feature = {
  id: "output-voice",
  title: "Sprachausgabe",
  outputs: [outputVoice],
  OutputView: VoiceView,
  api: {
    POST(request: Request, { path }: { path: string[] }) {
      if (path.length) return Response.json({ error: "Unbekannter Pfad." }, { status: 404 });
      return handleVoiceRequest(request);
    },
  },
};

export default feature;
