import { NextResponse } from "next/server";

type TileParams = {
  params: Promise<{ z: string; x: string; y: string }>;
};

export async function GET(_request: Request, context: TileParams) {
  const { z: zRaw, x: xRaw, y: yRaw } = await context.params;
  const z = Number.parseInt(zRaw, 10);
  const x = Number.parseInt(xRaw, 10);
  const y = Number.parseInt(yRaw, 10);

  if (
    !Number.isInteger(z) ||
    !Number.isInteger(x) ||
    !Number.isInteger(y) ||
    z < 0 ||
    z > 11
  ) {
    return NextResponse.json({ error: "Invalid tile coordinates" }, { status: 400 });
  }

  const maxIndex = 2 ** z - 1;
  if (x < 0 || x > maxIndex || y < 0 || y > maxIndex) {
    return NextResponse.json({ error: "Tile out of bounds" }, { status: 400 });
  }

  // Esri World Imagery uses /{z}/{y}/{x} order
  const upstreamUrl = `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`;

  try {
    const upstream = await fetch(upstreamUrl, {
      headers: {
        "User-Agent": "WindowSeatOfflineFlightMap/1.0",
      },
      next: { revalidate: 86400 },
    });

    if (!upstream.ok) {
      return new NextResponse(null, { status: upstream.status });
    }

    const arrayBuffer = await upstream.arrayBuffer();
    const contentType = upstream.headers.get("content-type") || "image/jpeg";

    return new NextResponse(arrayBuffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=604800, immutable",
      },
    });
  } catch {
    return new NextResponse(null, { status: 502 });
  }
}
