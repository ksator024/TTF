import { NextResponse, type NextRequest } from "next/server";
import { enabledFeatures, flagOverrides, type HttpMethod } from "@/core/registry";

/** Leitet `/api/f/<feature>/<...path>` an `api[METHOD]` im Manifest des Features weiter. */
function handler(method: HttpMethod) {
  return async (req: NextRequest, { params }: RouteContext<"/api/f/[feature]/[[...path]]">) => {
    const { feature, path = [] } = await params;
    const manifest = enabledFeatures(flagOverrides(req.nextUrl.searchParams.get("flags"))).find(
      (f) => f.id === feature,
    );
    if (!manifest?.api) return NextResponse.json({ error: "Feature unbekannt oder aus" }, { status: 404 });
    const fn = manifest.api[method];
    if (!fn) return NextResponse.json({ error: "Methode nicht erlaubt" }, { status: 405 });
    return fn(req, { path });
  };
}

export const GET = handler("GET");
export const POST = handler("POST");
export const PUT = handler("PUT");
export const PATCH = handler("PATCH");
export const DELETE = handler("DELETE");
