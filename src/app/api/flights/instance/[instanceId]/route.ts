import { NextResponse } from "next/server";
import { getAeroApiClient, isAeroApiConfigured } from "@/lib/flight/aeroapi";
import { flightLookupEngine } from "@/lib/flight/lookup";

type RouteContext = {
  params: Promise<{ instanceId: string }>;
};

export async function GET(request: Request, context: RouteContext) {
  const { instanceId } = await context.params;
  const decodedId = decodeURIComponent(instanceId);
  const { searchParams } = new URL(request.url);
  const bypassCache = searchParams.get("refresh") === "1";

  const isLocalCatalogId = decodedId.startsWith("inst:");
  const aeroClient = getAeroApiClient();

  if (aeroClient && !isLocalCatalogId) {
    const result = await aeroClient.getInstance(decodedId, { bypassCache });

    if (result.providerError && !result.flight) {
      const httpStatus =
        result.providerError.code === "unauthorized"
          ? 502
          : result.providerError.code === "rate_limited"
            ? 429
            : 503;
      return NextResponse.json(result, { status: httpStatus });
    }

    if (!result.flight) {
      return NextResponse.json(
        {
          error: "Flight instance not found in FlightAware AeroAPI.",
          instanceId: decodedId,
          aeroApiConfigured: true,
        },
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

  const result = flightLookupEngine.getInstance(decodedId, { bypassCache });

  if (!result.flight) {
    return NextResponse.json(
      {
        error: "Flight instance not found.",
        instanceId: decodedId,
        aeroApiConfigured: isAeroApiConfigured(),
      },
      { status: 404 }
    );
  }

  return NextResponse.json(
    {
      ...result,
      dataSource: "catalog" as const,
      aeroApiConfigured: isAeroApiConfigured(),
    },
    {
      status: 200,
      headers: {
        "Cache-Control": `private, max-age=${result.policy?.ttlSeconds ?? 60}`,
      },
    }
  );
}
