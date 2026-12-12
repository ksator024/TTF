"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { onIntentFor, onLocalReset, onProfile } from "@/core/data";

/** Lädt die Rollen-Seite neu, sobald eine Nachricht für das Profil kommt oder sich das Profil (Situation) ändert. */
export function LiveRefresh({ profileId }: { profileId: string }) {
  const router = useRouter();

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    // Mehrere Events kurz hintereinander → ein Refresh.
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => router.refresh(), 150);
    };
    const stops = [onIntentFor(profileId, refresh), onProfile(refresh, profileId), onLocalReset(refresh)];
    window.addEventListener("focus", refresh);
    return () => {
      clearTimeout(timer);
      stops.forEach((stop) => stop());
      window.removeEventListener("focus", refresh);
    };
  }, [profileId, router]);

  return null;
}
