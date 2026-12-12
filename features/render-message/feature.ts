import { POST } from "./route";

// The core registry discovers this manifest without edits to global routes.
export const feature = {
  id: "render-message",
  title: "Nachricht personalisieren",
  api: {
    POST(request: Request, { path }: { path: string[] }) {
      if (path.length) return Response.json({ error: "Unbekannter Pfad." }, { status: 404 });
      return POST(request);
    },
  },
};

export default feature;
