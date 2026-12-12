"use client";
import { useState } from "react";

/** Profil-Link anzeigen + kopieren bzw. teilen (iPhone: Teilen-Menü). */
export function CopyLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      if (typeof navigator.share === "function" && /iPhone|iPad|Android/i.test(navigator.userAgent)) {
        await navigator.share({ url, title: "Mein Profil" });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Abgebrochen oder Clipboard gesperrt → Link bleibt markierbar sichtbar.
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <code className="max-w-full truncate rounded-lg bg-surface-2 px-3 py-2 text-sm select-all">{url}</code>
      <button type="button" className="rounded-full border border-line px-4 py-2" onClick={copy}>
        {copied ? "Kopiert ✓" : "Link kopieren"}
      </button>
    </div>
  );
}
