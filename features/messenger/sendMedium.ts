"use client";
// messenger · Wie ich im Modus „Normal“ antworte: Tippen oder Sprache. Nur auf diesem Gerät gespeichert (kein Feld im Profil).
import { useCallback, useSyncExternalStore } from "react";

export type SendMedium = "text" | "speech";
const KEY = "meant.send.";
const EVENT = "meant:send-medium";

export function readSendMedium(profileId: string): SendMedium {
  try {
    return localStorage.getItem(KEY + profileId) === "speech" ? "speech" : "text";
  } catch {
    return "text";
  }
}

export function writeSendMedium(profileId: string, m: SendMedium) {
  try {
    localStorage.setItem(KEY + profileId, m);
  } catch {}
  window.dispatchEvent(new Event(EVENT));
}

const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
};

export function useSendMedium(profileId: string): [SendMedium, (m: SendMedium) => void] {
  const value = useSyncExternalStore(subscribe, () => readSendMedium(profileId), () => "text" as SendMedium);
  const set = useCallback((m: SendMedium) => writeSendMedium(profileId, m), [profileId]);
  return [value, set];
}
