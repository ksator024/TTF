"use client";

import { useEffect, useState } from "react";
import type { Intent, Profile } from "@/core/contract";
import { listIntentsFor, onIntentFor, onLocalReset } from "@/core/data";
import styles from "./compose.module.css";

export function Received({ id, profiles }: { id: string; profiles?: Profile[] }) {
  const [messages, setMessages] = useState<Intent[]>([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let version = 0;
    async function refresh() {
      const current = ++version;
      try {
        const items = await listIntentsFor(id, 5);
        if (current !== version) return;
        setMessages(items);
        setFailed(false);
      } catch {
        if (current === version) setFailed(true);
      }
    }
    const stop = onIntentFor(id, refresh);
    const reset = onLocalReset(refresh);
    window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh);
    void refresh();
    return () => {
      version++;
      stop();
      reset();
      window.removeEventListener("focus", refresh);
      window.removeEventListener("online", refresh);
    };
  }, [id]);

  if (!messages.length && !failed) return null;
  return (
    <section className={styles.card} aria-label="Empfangen">
      <h2>Empfangen</h2>
      {failed && <p role="alert">Eingang konnte nicht aktualisiert werden.</p>}
      <div aria-live="polite">
        {messages.map(item => (
          <article key={item.id} className={styles.received}>
            <div className={styles.meta}>
              <strong>{profiles?.find(p => p.id === item.senderId)?.name ?? item.senderId}</strong>
              {Number.isFinite(Date.parse(item.createdAt)) && (
                <time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString("de-AT", {
                  dateStyle: "short", timeStyle: "short",
                })}</time>
              )}
            </div>
            <p dir="auto" lang={item.original.language ?? item.language}>{item.original.text}</p>
            {item.original.audioUrl && /^(https?:\/\/|blob:|data:audio\/|\/(?!\/))/i.test(item.original.audioUrl) && (
              <audio controls preload="none" src={item.original.audioUrl} />
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
