"use client";
// messenger · /reset: löscht alle Nachrichten, Antworten und Profile außer den 3 Testprofilen und den /demo-Profilen (Fabio, Franz).
// Schutz gegen versehentliches Aufrufen: nur mit ?ok=meant und erst nach Klick auf den Button.
import { useState } from "react";
import Link from "next/link";
import { getSupabase, isLocalMode, resetLocal, updateProfile, upsertProfiles } from "@/core/data";
import { DEMO_STAGE_IDS, SEED_PROFILES } from "./seed";

const KEEP = [...SEED_PROFILES.map((p) => p.id), ...DEMO_STAGE_IDS];

/** Lokale Merker auf diesem Gerät (angemeldetes Profil, Darstellungs-Cache, Sende-Medium). */
function clearDevice() {
  try {
    for (const k of Object.keys(localStorage)) {
      if (k === "meant.me" || k.startsWith("meant.render.") || k.startsWith("meant.send.") || k === "ttf:profiles:me") localStorage.removeItem(k);
    }
  } catch {}
}

async function wipe(): Promise<string> {
  if (isLocalMode()) {
    resetLocal();
    clearDevice();
    return "Lokale Daten gelöscht.";
  }
  const db = getSupabase();
  const r = await db.from("replies").delete().not("id", "is", null);
  if (r.error) throw new Error(`Antworten: ${r.error.message}`);
  const i = await db.from("intents").delete().not("id", "is", null);
  if (i.error) throw new Error(`Nachrichten: ${i.error.message}`);
  const p = await db.from("profiles").delete().not("id", "in", `(${KEEP.map((id) => `"${id}"`).join(",")})`).select("id");
  if (p.error) throw new Error(`Profile: ${p.error.message}`);
  // Testprofile wieder in den Ausgangszustand (fehlende anlegen, Situation zurück); Fabio/Franz auf Normal.
  await upsertProfiles(SEED_PROFILES);
  for (const id of DEMO_STAGE_IDS) await updateProfile(id, { situation: "default" }).catch(() => undefined);
  clearDevice();
  return `Fertig. ${p.data?.length ?? 0} Profile entfernt, alle Nachrichten gelöscht.`;
}

export function Reset({ allowed }: { allowed: boolean }) {
  const [state, setState] = useState<{ busy: boolean; msg?: string; error?: string }>({ busy: false });

  if (!allowed) {
    return (
      <main className="mx-auto flex max-w-md flex-1 flex-col justify-center gap-3 p-8">
        <h1 className="text-2xl font-semibold">Reset</h1>
        <p className="text-muted">Diese Seite braucht den Parameter aus dem Team-Chat.</p>
      </main>
    );
  }

  return (
    <main className="mx-auto flex max-w-md flex-1 flex-col justify-center gap-4 p-8">
      <h1 className="text-2xl font-semibold">Alles zurücksetzen</h1>
      <p className="text-muted">
        Löscht alle Nachrichten und Antworten und alle Profile außer Lisa, Tom, Aiko, Fabio und Franz. Auch die Jury-Profile sind danach weg.
        Das lässt sich nicht rückgängig machen.
      </p>
      <button
        type="button"
        disabled={state.busy}
        onClick={() => {
          setState({ busy: true });
          wipe()
            .then((msg) => setState({ busy: false, msg }))
            .catch((e) => setState({ busy: false, error: e instanceof Error ? e.message : String(e) }));
        }}
        className="h-12 rounded-full bg-urgent font-semibold text-white disabled:opacity-50"
      >
        {state.busy ? "Wird gelöscht …" : "Jetzt alles löschen"}
      </button>
      {state.msg && (
        <p role="status">
          {state.msg} <Link href="/" className="font-medium text-accent underline">Zur Startseite</Link>
        </p>
      )}
      {state.error && <p role="alert" className="text-urgent">{state.error}</p>}
    </main>
  );
}
