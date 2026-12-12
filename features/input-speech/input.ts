// input-speech · InputAdapter für die Client-Registry (core/registry/inputs.ts).
// Für die Oberfläche lieber <SpeechInputField> nutzen (Textfeld + 🎤, funktioniert auch ohne Mikro/Key).
// Wer den Adapter direkt nutzt: capture() aus einem Tippen starten, mit stop() beenden
// (isStoppable() prüft das), Fehler mit speechErrorMessage() anzeigen.
import { defineInputs } from "@/core/registry/types";
import { createSpeechInput } from "./adapter";

/** Eine Instanz reicht: jeder capture() bekommt einen eigenen Recorder. Sprache = automatisch. */
export const inputSpeech = createSpeechInput();

export { isStoppable, speechErrorMessage, type SpeechInputAdapter } from "./adapter";

export default defineInputs([inputSpeech]);
