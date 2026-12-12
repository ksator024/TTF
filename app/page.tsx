import { Suspense } from "react";
import Link from "next/link";
import { enabledFeatures, flagOverrides } from "@/core/registry";
import { allProfiles } from "@/core/registry/profiles";
// Übergang: bis `features/profiles` selbst `HomePanel: Onboarding` setzt, bindet der Core es hier ein.
import { Onboarding } from "@/features/profiles/Onboarding";
import { Wordmark } from "@/design/brand";
import { SEED_IDS } from "@/features/messenger/seed";
import { JuryStart } from "@/features/messenger/JuryStart";

/**
 * Einstieg (#88): `HomePanel`s der aktiven Features (z. B. profiles → Onboarding),
 * darunter die 3 Testprofile des Teams → Messenger `/app?als=<id>` (#160).
 * Rollen-Ansicht `/r/<id>` und Bühne `/stage` bleiben erreichbar, aber nicht mehr verlinkt.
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
  const team = (await allProfiles()).filter((p) => SEED_IDS.has(p.id));

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-8 px-5 py-12">
      <header className="flex flex-col items-center gap-2 text-center">
        <h1>
          <Wordmark className="text-5xl" />
        </h1>
        <p className="text-muted">Nachrichten, die so ankommen, wie du sie gerade brauchst.</p>
      </header>

      <section className="rounded-3xl border-2 border-accent bg-surface p-6 shadow-card">
        <JuryStart />
      </section>

      <details className="group rounded-3xl border border-line bg-surface p-6">
        <summary className="cursor-pointer text-lg font-semibold">Eigenes Profil anlegen oder anmelden</summary>
        <div className="mt-5 flex flex-col gap-5">
        {panels.map(({ id, HomePanel }) =>
          HomePanel ? (
            <div key={id} data-feature={id}>
              <HomePanel />
            </div>
          ) : null,
        )}
        {fallbackOnboarding && (
          <div data-feature="profiles">
            <Onboarding />
          </div>
        )}
        </div>
      </details>

      {team.length > 0 && (
        <nav aria-label="Testprofile" className="flex flex-col items-center gap-3 text-sm text-muted">
          <span>Testprofile fürs Team</span>
          <div className="flex flex-wrap justify-center gap-2">
            {team.map((p) => (
              <Link key={p.id} href={`/app?als=${encodeURIComponent(p.id)}`} className="rounded-full border border-line px-4 py-2 text-ink">
                {p.name}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </main>
  );
}
