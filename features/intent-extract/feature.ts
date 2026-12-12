import { POST } from "./route";

export const feature = {
  id: "intent-extract",
  title: "Absicht erkennen",
  api: {
    POST(request: Request, { path }: { path: string[] }) {
      if (path.length) return Response.json({ error: "Unbekannter Pfad." }, { status: 404 });
      return POST(request);
    },
  },
};

export default feature;
