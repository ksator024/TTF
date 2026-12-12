import { Suspense } from "react";
import { notFound } from "next/navigation";
import { mockIntent } from "@/core/mocks";
import { enabledFeatures, flagOverrides, getFeature, pickOutput } from "@/core/registry";
import { findProfile } from "@/core/registry/profiles";

export default function RolePage(props: PageProps<"/r/[profil]">) {
  return (
    <Suspense fallback={<main className="p-6">Lädt …</main>}>
      <Role {...props} />
    </Suspense>
  );
}

async function Role({ params, searchParams }: PageProps<"/r/[profil]">) {
  const { profil } = await params;
  const { flags } = await searchParams;
  const profile = await findProfile(decodeURIComponent(profil));
  if (!profile) notFound();

  const features = enabledFeatures(flagOverrides(flags));
  const enabledIds = features.map((f) => f.id);
  const ctx = { profile, situation: profile.situation };

  // Vorschau mit Mock-Intent, bis die Datenschicht echte Intents liefert.
  const adapter = pickOutput(ctx, features);
  const rendering = adapter ? await adapter.render({ ...ctx, intent: mockIntent }) : undefined;
  const View = rendering ? getFeature(rendering.adapterId, features)?.OutputView : undefined;

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 p-6">
      <header>
        <h1 className="text-2xl font-semibold">{profile.name}</h1>
        <p className="text-sm opacity-70">
          {profile.language} · {profile.needs.join(", ")} · Situation: {profile.situation}
        </p>
      </header>

      <section aria-label="Ausgabe" className="flex flex-col gap-2">
        <h2 className="text-sm font-medium uppercase opacity-60">Vorschau (Mock-Intent)</h2>
        {!rendering ? (
          <p className="opacity-70">Kein passender OutputAdapter aktiv.</p>
        ) : View ? (
          <View rendering={rendering} profile={profile} intent={mockIntent} />
        ) : (
          <p>{rendering.text}</p>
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
