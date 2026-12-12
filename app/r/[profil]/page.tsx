import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Intent } from "@/core/contract";
import { listIntentsFor } from "@/core/data";
import { mockIntent } from "@/core/mocks";
import { enabledFeatures, flagOverrides, getFeature, pickOutput } from "@/core/registry";
import { findProfile } from "@/core/registry/profiles";
import { LiveRefresh } from "./LiveRefresh";
import { renderCached } from "./renderings";

/** Wie viele der neuesten Nachrichten gerendert werden (jede kostet beim ersten Mal einen LLM-Aufruf). */
const LATEST = 3;

export default function RolePage(props: PageProps<"/r/[profil]">) {
  return (
    <Suspense fallback={<main className="p-6">Lädt …</main>}>
      <Role {...props} />
    </Suspense>
  );
}

async function receivedIntents(profileId: string): Promise<Intent[]> {
  try {
    return await listIntentsFor(profileId, LATEST);
  } catch (e) {
    // Lokaler Modus (localStorage gibt es nur im Browser) oder Supabase nicht erreichbar.
    console.warn("[r/profil] Nachrichten lesen fehlgeschlagen:", e);
    return [];
  }
}

async function Role({ params, searchParams }: PageProps<"/r/[profil]">) {
  const { profil } = await params;
  const { flags } = await searchParams;
  const profile = await findProfile(decodeURIComponent(profil));
  if (!profile) notFound();

  const features = enabledFeatures(flagOverrides(flags));
  const enabledIds = features.map((f) => f.id);
  const ctx = { profile, situation: profile.situation };

  const received = await receivedIntents(profile.id);
  const isPreview = received.length === 0;
  const intents = isPreview ? [mockIntent] : received;

  const adapter = pickOutput(ctx, features);
  const outputs = adapter
    ? await Promise.all(
        intents.map(async (intent) => {
          const rendering = await renderCached(adapter, ctx, intent);
          const View = getFeature(rendering.adapterId, features)?.OutputView;
          return { intent, rendering, View };
        }),
      )
    : [];

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 p-6">
      <LiveRefresh profileId={profile.id} />
      <header>
        <h1 className="text-2xl font-semibold">{profile.name}</h1>
        <p className="text-sm opacity-70">
          {profile.language} · {profile.needs.join(", ")} · Situation: {profile.situation}
        </p>
      </header>

      <section aria-label="Ausgabe" className="flex flex-col gap-4" aria-live="polite">
        <h2 className="text-sm font-medium uppercase opacity-60">
          {isPreview ? "Vorschau (Beispiel-Nachricht)" : "Nachrichten"}
        </h2>
        {!adapter ? (
          <p className="opacity-70">Kein passender OutputAdapter aktiv.</p>
        ) : (
          outputs.map(({ intent, rendering, View }) =>
            View ? (
              <View key={intent.id} rendering={rendering} profile={profile} intent={intent} />
            ) : (
              <p key={intent.id}>{rendering.text}</p>
            ),
          )
        )}
      </section>

      {features.map(({ id, RolePanel }) =>
        RolePanel ? (
          <section key={id} data-feature={id}>
            <RolePanel profile={profile} enabledFeatures={enabledIds} />
          </section>
        ) : null,
      )}
    </main>
  );
}
