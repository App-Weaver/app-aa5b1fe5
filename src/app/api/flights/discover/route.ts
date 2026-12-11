import { NextResponse } from "next/server";
import { getAeroApiClient, isAeroApiConfigured } from "@/lib/flight/aeroapi";
import { flightLookupEngine } from "@/lib/flight/lookup";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const flightNumber = searchParams.get("q") ?? "";
  const date = searchParams.get("date") ?? undefined;
  const originIata = searchParams.get("origin") ?? undefined;
  const destinationIata = searchParams.get("destination") ?? undefined;

  const aeroClient = getAeroApiClient();
  if (aeroClient) {
    const result = await aeroClient.discover({
      flightNumber,
      date,
      originIata,
      destinationIata,
    });

    return NextResponse.json(result, {
      status: 200,
      headers: {
        "Cache-Control": `private, max-age=${result.cacheTtlSeconds}`,
      },
    });
  }

  const fallback = flightLookupEngine.discover({
    flightNumber,
    date,
    originIata,
    destinationIata,
  });

  const payload = {
    ...fallback,
    dataSource: "catalog" as const,
    aeroApiConfigured: isAeroApiConfigured(),
  };

  return NextResponse.json(payload, {
    status: 200,
    headers: {
      "Cache-Control": `private, max-age=${fallback.cacheTtlSeconds}`,
    },
  });
}
