import Link from "next/link";
import { mockProfiles } from "@/core/mocks";

/** Einstieg: Seed-Profile + Bühne. Eigene Profile per Link `/r/<id>`. */
export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-8">
      <h1 className="text-3xl font-semibold tracking-tight">Intent</h1>
      <nav className="flex flex-wrap justify-center gap-3">
        {mockProfiles.map((p) => (
          <Link key={p.id} href={`/r/${p.id}`} className="rounded-full border px-4 py-2">
            {p.name}
          </Link>
        ))}
        <Link href="/stage" className="rounded-full border px-4 py-2">
          Bühne
        </Link>
      </nav>
    </main>
  );
}
