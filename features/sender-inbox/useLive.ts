"use client";

import { useEffect, useState } from "react";
import { isLocalMode, listIntentsFrom, listProfiles, listReplies, onIntent, onLocalReset, onProfile, onReply } from "@/core/data";
import { mockProfiles } from "@/core/mocks/profiles";

type Source<T> = {
  read: (id: string) => Promise<T>;
  watch: (id: string, refresh: () => void) => () => void;
};

export const sent = {
  read: async (id: string) => {
    const [intents, loaded] = await Promise.all([listIntentsFrom(id), listProfiles()]);
    const profiles = !loaded.length && isLocalMode() ? mockProfiles : loaded;
    return { intents, profiles };
  },
  watch(id: string, refresh: () => void) {
    const stopIntents = onIntent(intent => { if (intent.senderId === id) refresh(); });
    const stopProfiles = onProfile(refresh);
    return () => { stopIntents(); stopProfiles(); };
  },
};

export const answers = {
  read: listReplies,
  watch: (id: string, refresh: () => void) => onReply(refresh, id),
};

// Parents key each view by ID. Start listening before reading, so the first
// snapshot cannot overwrite an update or a reset received while it was loading.
export function useLive<T>(source: Source<T>, id: string) {
  const [data, setData] = useState<T>();
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);

  useEffect(() => {
    let generation = 0;
    async function refresh() {
      const current = ++generation;
      try {
        const result = await source.read(id);
        if (generation !== current) return;
        setData(result);
        setFailed(false);
      } catch {
        if (generation === current) setFailed(true);
      }
    }
    const stop = source.watch(id, refresh);
    const reset = onLocalReset(refresh);
    window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh);
    void refresh();
    return () => {
      generation++;
      stop();
      reset();
      window.removeEventListener("focus", refresh);
      window.removeEventListener("online", refresh);
    };
  }, [source, id, attempt]);

  return { data, failed, retry: () => retry(n => n + 1) };
}
