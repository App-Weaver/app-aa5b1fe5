import { NextResponse } from "next/server";
import { flightLookupEngine } from "@/lib/flight/lookup";

type RouteContext = {
  params: Promise<{ instanceId: string }>;
};

export async function GET(request: Request, context: RouteContext) {
  const { instanceId } = await context.params;
  const decodedId = decodeURIComponent(instanceId);
  const { searchParams } = new URL(request.url);
  const bypassCache = searchParams.get("refresh") === "1";

  const result = flightLookupEngine.getInstance(decodedId, { bypassCache });

  if (!result.flight) {
    return NextResponse.json(
      { error: "Flight instance not found.", instanceId: decodedId },
      { status: 404 }
    );
  }

  return NextResponse.json(result, {
    status: 200,
    headers: {
      "Cache-Control": `private, max-age=${result.policy?.ttlSeconds ?? 60}`,
    },
  });
}
