import { POST } from "./route";

// Wird von der Core-Registry (#18) gefunden: POST /api/f/original-view.
// Die Ansicht selbst (`OriginalView`) betten Output-Features in ihre Ausgabe ein.
export const feature = {
  id: "original-view",
  title: "Original ansehen",
  api: {
    POST(request: Request, { path }: { path: string[] }) {
      if (path.length) return Response.json({ error: "Unbekannter Pfad." }, { status: 404 });
      return POST(request);
    },
  },
};

export default feature;
