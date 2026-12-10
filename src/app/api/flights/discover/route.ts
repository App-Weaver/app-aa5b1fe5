import { NextResponse } from "next/server";
import { flightLookupEngine } from "@/lib/flight/lookup";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const flightNumber = searchParams.get("q") ?? "";
  const date = searchParams.get("date") ?? undefined;
  const originIata = searchParams.get("origin") ?? undefined;
  const destinationIata = searchParams.get("destination") ?? undefined;

  const result = flightLookupEngine.discover({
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
