// output-voice · Ein Player pro Seite (#132).
// Auf /r/[profil] stehen mehrere Sprach-Karten untereinander. Sie teilen sich EINEN VoicePlayer:
// einmal „Ton aktivieren“ gilt für alle Karten, die Warteschlange verhindert Überlappen, und
// jede Nachricht wird höchstens einmal automatisch vorgelesen.
import { VoicePlayer } from "./player";

const players = new Map<string, VoicePlayer>();
const played = new Set<string>();
const listeners = new Set<() => void>();

export function sharedPlayer(endpoint = "/api/f/output-voice"): VoicePlayer {
  let p = players.get(endpoint);
  if (!p) players.set(endpoint, (p = new VoicePlayer(endpoint)));
  return p;
}

/** Diese Nachricht vorlesen? true nur beim ersten Mal – danach nie wieder automatisch. */
export function claimPlayback(key: string): boolean {
  if (played.has(key)) return false;
  played.add(key);
  return true;
}

/** Vorlesen scheiterte (z. B. Ton gesperrt) → beim nächsten „Ton aktivieren“ nachholen. */
export function releasePlayback(key: string): void {
  played.delete(key);
}

export function wasPlayed(key: string): boolean {
  return played.has(key);
}

/** Für useSyncExternalStore: Karten erfahren, wenn eine andere Karte den Ton freigeschaltet hat. */
export function subscribeUnlock(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function notifyUnlock(): void {
  listeners.forEach((cb) => cb());
}
