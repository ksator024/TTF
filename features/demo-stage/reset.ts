// demo-stage · Reset der Bühne ohne Löschen in der Datenbank:
// Reset merkt sich einen Zeitpunkt, die Bühne blendet alles davor aus.
// Andere Stage-Panels können `getStageResetAt()` / `onStageReset()` mitnutzen.

const KEY = "ttf:demo-stage:resetAt";
const CHANNEL = "ttf-demo-stage";

const hasWindow = () => typeof window !== "undefined";

/** ISO-Zeitpunkt des letzten Resets, sonst null. */
export function getStageResetAt(): string | null {
  if (!hasWindow()) return null;
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

/** Setzt den Reset-Zeitpunkt (null = alles wieder zeigen) und informiert alle Tabs. */
export function setStageResetAt(at: string | null): void {
  if (!hasWindow()) return;
  try {
    if (at) window.localStorage.setItem(KEY, at);
    else window.localStorage.removeItem(KEY);
  } catch {
    // privater Modus o. Ä. → nur dieser Tab
  }
  listeners.forEach((cb) => cb(at));
  try {
    const ch = new BroadcastChannel(CHANNEL);
    ch.postMessage(at);
    ch.close();
  } catch {
    // ohne BroadcastChannel reicht das storage-Event
  }
}

const listeners = new Set<(at: string | null) => void>();

/** Wird bei jedem Reset (auch aus anderen Tabs) aufgerufen. */
export function onStageReset(cb: (at: string | null) => void): () => void {
  listeners.add(cb);
  if (!hasWindow()) return () => listeners.delete(cb);
  const onStorage = (e: StorageEvent) => e.key === KEY && cb(e.newValue);
  window.addEventListener("storage", onStorage);
  let ch: BroadcastChannel | null = null;
  try {
    ch = new BroadcastChannel(CHANNEL);
    ch.onmessage = (e: MessageEvent<string | null>) => cb(e.data);
  } catch {
    ch = null;
  }
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
    ch?.close();
  };
}

/** true, wenn der Zeitstempel nach dem Reset liegt (oder es keinen Reset gibt). */
export function isAfterReset(createdAt: string, resetAt: string | null): boolean {
  if (!resetAt) return true;
  const t = Date.parse(createdAt);
  return !Number.isFinite(t) || t > Date.parse(resetAt);
}
