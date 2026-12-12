// input-gesture · InputAdapter für die Client-Registry (core/registry/inputs.ts).
// capture() öffnet die Kamera ohne sichtbare Vorschau; für die Oberfläche lieber <GestureReply> nutzen.
import type { InputAdapter, InputResult } from "@/core/contract";
import { defineInputs } from "@/core/registry/types";
import { GESTURES, GestureWatcher, isCameraSupported, type GestureKind } from "./client/gestures";

/** Geste → Antwort im Vertragsformat. Wird auch von <GestureReply> benutzt. */
export function gestureResult(kind: GestureKind, language?: string): InputResult {
  const g = GESTURES[kind];
  const label = language && /^en\b/i.test(language) ? g.en : g.de;
  return {
    original: { text: `${g.emoji} ${label}`, medium: "gesture", language },
    answer: g.answer,
  };
}

export const inputGesture: InputAdapter = {
  id: "input-gesture",
  medium: "gesture",
  usage: ["reply"],
  isSupported: isCameraSupported,

  async capture(signal?: AbortSignal): Promise<InputResult> {
    const video = document.createElement("video");
    const watcher = new GestureWatcher(video);
    try {
      await watcher.start();
      const kind = await watcher.watch(undefined, signal);
      return gestureResult(kind, navigator.language);
    } finally {
      watcher.stop();
    }
  },
};

export default defineInputs([inputGesture]);
