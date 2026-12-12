// input-speech · API-Route: POST audio/* (?language=de) → { text, language }
// Wird von Core (A) unter /api/input-speech eingebunden.
import { handleTranscribeRequest } from "../server/stt";

export const runtime = "nodejs";

export const POST = handleTranscribeRequest;
