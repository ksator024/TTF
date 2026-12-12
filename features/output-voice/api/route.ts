// output-voice · API-Route: POST { text, voiceId?, emotion?, language? } → audio/mpeg
// Wird über die Auto-Discovery von Core (A) unter /api/output-voice eingebunden.
import { handleVoiceRequest } from "../server/tts";

export const runtime = "nodejs";

export const POST = handleVoiceRequest;
