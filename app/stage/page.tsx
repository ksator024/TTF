import { Suspense } from "react";
import { enabledFeatures, flagOverrides } from "@/core/registry";
import { demoProfiles } from "@/core/registry/profiles";

export default function StagePage(props: PageProps<"/stage">) {
  return (
    <Suspense fallback={<main className="p-8">Lädt …</main>}>
      <Stage {...props} />
    </Suspense>
  );
}

async function Stage({ searchParams }: PageProps<"/stage">) {
  const { flags } = await searchParams;
  const features = enabledFeatures(flagOverrides(flags));
  const enabledIds = features.map((f) => f.id);
  const panels = features.filter((f) => f.StagePanel);
  const profiles = await demoProfiles();

  return (
    <main className="flex min-h-screen flex-1 flex-col gap-6 p-8">
      <h1 className="text-3xl font-semibold tracking-tight">Meant · Bühne</h1>
      {panels.length === 0 ? (
        <div className="flex flex-1 items-center justify-center rounded-2xl border-2 border-dashed border-current/20 opacity-60">
          Bühne ist leer
        </div>
      ) : (
        <div className="grid flex-1 gap-6 lg:grid-cols-2">
          {panels.map(({ id, StagePanel }) =>
            StagePanel ? (
              <section key={id} data-feature={id}>
                <StagePanel profiles={profiles} enabledFeatures={enabledIds} />
              </section>
            ) : null,
          )}
        </div>
      )}
    </main>
  );
}
