import { Suspense } from "react";
import { Reset } from "@/features/messenger/Reset";

export const metadata = { title: "Meant · Reset", robots: { index: false } };

/** Team-Werkzeug: alles zurücksetzen (nur mit ?ok=meant, dann Button). */
export default function ResetPage(props: PageProps<"/reset">) {
  return (
    <Suspense fallback={<main className="p-8">Lädt …</main>}>
      <ResetContent {...props} />
    </Suspense>
  );
}

async function ResetContent({ searchParams }: PageProps<"/reset">) {
  const { ok } = await searchParams;
  return <Reset allowed={ok === "meant"} />;
}
