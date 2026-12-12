import { Suspense } from "react";
import Link from "next/link";
import { enabledFeatures, flagOverrides } from "@/core/registry";
import { allProfiles } from "@/core/registry/profiles";
// Übergang: bis `features/profiles` selbst `HomePanel: Onboarding` setzt, bindet der Core es hier ein.
import { Onboarding } from "@/features/profiles/Onboarding";

/**
 * Einstieg (#88): `HomePanel`s der aktiven Features (z. B. profiles → Onboarding),
 * darunter „App öffnen“ + Profile → Messenger `/app?als=<id>` (#160);
 * Rollen-Ansicht `/r/<id>` und Bühne als Plan B.
 */
export default function Home(props: PageProps<"/">) {
  return (
    <Suspense fallback={<main className="p-8">Lädt …</main>}>
      <HomeContent {...props} />
    </Suspense>
  );
}

async function HomeContent({ searchParams }: PageProps<"/">) {
  const { flags } = await searchParams;
  const features = enabledFeatures(flagOverrides(flags));
  const panels = features.filter((f) => f.HomePanel);
  const fallbackOnboarding = !panels.length && features.some((f) => f.id === "profiles");
  const profiles = await allProfiles();

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-8 p-8">
      <h1 className="text-3xl font-semibold tracking-tight">Meant</h1>
      {panels.map(({ id, HomePanel }) =>
        HomePanel ? (
          <section key={id} data-feature={id} className="w-full">
            <HomePanel />
          </section>
        ) : null,
      )}
      {fallbackOnboarding && (
        <section data-feature="profiles" className="w-full">
          <Onboarding />
        </section>
      )}
      <Link
        href="/app"
        className="rounded-full bg-accent px-6 py-3 text-lg font-semibold text-on-accent"
      >
        App öffnen
      </Link>
      <nav aria-label="Profile" className="flex flex-wrap justify-center gap-3">
        {profiles.map((p) => (
          <Link
            key={p.id}
            href={`/app?als=${encodeURIComponent(p.id)}`}
            className="rounded-full border border-line px-4 py-2"
          >
            {p.name}
          </Link>
        ))}
      </nav>
      <nav aria-label="Plan B" className="flex flex-wrap justify-center gap-3 text-sm text-muted">
        <span>Rollen-Ansicht (Plan B):</span>
        {profiles.map((p) => (
          <Link key={p.id} href={`/r/${encodeURIComponent(p.id)}`} className="underline">
            {p.name}
          </Link>
        ))}
        <Link href="/stage" className="underline">
          Bühne
        </Link>
      </nav>
    </main>
  );
}
