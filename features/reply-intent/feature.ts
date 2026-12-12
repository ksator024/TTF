import { POST } from "./route";

export const feature = {
  id: "reply-intent",
  title: "Antwort verstehen",
  api: {
    POST(request: Request, { path }: { path: string[] }) {
      if (path.length) return Response.json({ error: "Unbekannter Pfad." }, { status: 404 });
      return POST(request);
    },
  },
};

export default feature;
