"use client";
// messenger · Sprachnachricht abspielen: ElevenLabs über /api/f/output-voice, mit Stimmen-Kette.
// Erst die Stimme der Absenderin; kennt das ElevenLabs-Konto sie nicht (404 voice_not_found),
// dann die Standardstimme, erst danach die Browser-Stimme. Eine fehlgeschlagene Stimme wird gemerkt.
import type { Profile } from "@/core/contract";
import { VoicePlayer, type VoiceRequest } from "@/features/output-voice/client/player";
import { FALLBACK_VOICE } from "./seed";

const SILENT = "data:audio/wav;base64,UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSADAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==";
const bad = new Set<string>();
let audio: HTMLAudioElement | null = null;
let browser: VoicePlayer | null = null;
let unlocked = false;
let url: string | null = null;

/** Im Tipp-Handler aufrufen (iOS): schaltet das wiederverwendete <audio> frei. */
export function unlockVoice() {
  audio ??= new Audio();
  audio.setAttribute("playsinline", "");
  if (!unlocked) {
    audio.src = SILENT;
    audio.play().then(() => (unlocked = true), () => undefined);
  }
  browser ??= new VoicePlayer();
  if (!browser.unlocked) void browser.unlock().catch(() => undefined);
}

export const voiceUnlocked = () => unlocked;

// Demo Szene 1 (#169): Der Chat startet leer, Lisas Sprachmemo ist die erste Sprachnachricht – es gibt
// vorher nichts zum Antippen. Deshalb gibt schon der erste beliebige Tipp im Messenger (z. B. Chat öffnen)
// den Ton frei; danach spielen neue Sprachnachrichten von selbst. iOS zählt click/touchend als Nutzeraktion.
if (typeof window !== "undefined") {
  const events = ["click", "touchend", "keydown"] as const;
  // Erst abmelden, wenn die Freigabe wirklich geklappt hat – sonst beim nächsten Tipp nochmal.
  const onFirstTap = () => {
    if (unlocked) events.forEach((e) => window.removeEventListener(e, onFirstTap, true));
    else unlockVoice();
  };
  events.forEach((e) => window.addEventListener(e, onFirstTap, true));
}

export function stopVoice() {
  audio?.pause();
  if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
}

function playBlob(blob: Blob): Promise<void> {
  audio ??= new Audio();
  const el = audio;
  if (url) URL.revokeObjectURL(url);
  url = URL.createObjectURL(blob);
  el.src = url;
  return new Promise<void>((resolve, reject) => {
    const done = () => {
      el.removeEventListener("ended", done);
      el.removeEventListener("pause", done);
      resolve();
    };
    el.addEventListener("ended", done);
    el.addEventListener("pause", done);
    el.play().catch((e) => {
      done();
      reject(e);
    });
  });
}

/** Spielt den Text; gibt zurück, womit gespielt wurde. */
export async function playVoice(req: VoiceRequest, sender?: Pick<Profile, "voiceId">): Promise<"elevenlabs" | "browser"> {
  const voices = [sender?.voiceId, FALLBACK_VOICE].filter((v, i, a): v is string => !!v && !bad.has(v) && a.indexOf(v) === i);
  for (const voiceId of voices) {
    try {
      const res = await fetch("/api/f/output-voice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...req, voiceId }),
      });
      if (res.ok && (res.headers.get("Content-Type") ?? "").startsWith("audio/")) {
        await playBlob(await res.blob());
        return "elevenlabs";
      }
      const info = (await res.json().catch(() => ({}))) as { reason?: string };
      console.warn(`[messenger] Stimme ${voiceId} nicht nutzbar:`, info.reason ?? res.status);
      // Nur eine fehlende Stimme merken; Key/Limit-Fehler betreffen jede Stimme.
      if (!/elevenlabs-(400|404|422)/.test(info.reason ?? "")) break;
      bad.add(voiceId);
    } catch (e) {
      console.warn("[messenger] Sprachausgabe fehlgeschlagen", e);
      break;
    }
  }
  browser ??= new VoicePlayer();
  await browser.speakBrowser(req, "elevenlabs-unavailable");
  return "browser";
}
