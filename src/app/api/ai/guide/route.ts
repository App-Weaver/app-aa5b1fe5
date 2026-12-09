import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth/server";

interface LandmarkInput {
  name: string;
  region: string;
  side: string;
  etaMinutes: number;
  crossTrackKm: number;
  spotterTip: string;
}

export async function POST(request: Request) {
  // 1. Always verify signed-in Neon Auth session on the server first
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json(
      {
        error: "Sign in to generate an AI Window-Seat Field Guide.",
        code: "unauthorized",
      },
      { status: 401 }
    );
  }

  const aiUrl = process.env.APP_GENERATOR_AI_URL;
  const aiToken = process.env.APP_GENERATOR_AI_TOKEN;
  if (!aiUrl || !aiToken) {
    return NextResponse.json(
      {
        error: "AI Window-Seat Guide is currently unavailable in this environment.",
        code: "unavailable",
      },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const mode = body.mode === "extract" ? "extract" : "summarize";
    const flightNumber = String(body.flightNumber ?? "").trim().toUpperCase().slice(0, 16);
    const originCode = String(body.originCode ?? "").trim().toUpperCase().slice(0, 4);
    const originCity = String(body.originCity ?? "").trim().slice(0, 60);
    const destinationCode = String(body.destinationCode ?? "").trim().toUpperCase().slice(0, 4);
    const destinationCity = String(body.destinationCity ?? "").trim().slice(0, 60);
    const seatSide = body.seatSide === "right" ? "right" : "left";
    const durationMinutes = Math.max(20, Math.min(1440, Math.round(Number(body.durationMinutes) || 180)));
    const distanceKm = Math.max(50, Math.min(20000, Math.round(Number(body.distanceKm) || 1000)));
    const rawLandmarks = Array.isArray(body.landmarks) ? body.landmarks.slice(0, 12) : [];

    if (!flightNumber || !originCode || !destinationCode) {
      return NextResponse.json(
        { error: "Flight route details are required.", code: "invalid_request" },
        { status: 400 }
      );
    }

    const landmarks: LandmarkInput[] = rawLandmarks.map((item: Record<string, unknown>) => ({
      name: String(item.name ?? "").slice(0, 80),
      region: String(item.region ?? "").slice(0, 60),
      side: item.side === "right" || item.side === "below" ? String(item.side) : "left",
      etaMinutes: Math.max(0, Math.round(Number(item.etaMinutes) || 0)),
      crossTrackKm: Math.max(0, Math.round(Number(item.crossTrackKm) || 0)),
      spotterTip: String(item.spotterTip ?? "").slice(0, 180),
    }));

    const landmarkLines = landmarks.length
      ? landmarks
          .map(
            (l) =>
              `- ${l.name} (${l.region}) at T+${l.etaMinutes}m, ${l.side} side, ${l.crossTrackKm} km off track. Tip: ${l.spotterTip}`
          )
          .join("\n")
      : "- Open ocean or broad continental terrain along the great-circle track.";

    const inputText = [
      `Flight: ${flightNumber}`,
      `Route: ${originCode} (${originCity}) to ${destinationCode} (${destinationCity})`,
      `Distance: ${distanceKm} km | Duration: ${durationMinutes} minutes`,
      `Passenger Window Seat: ${seatSide.toUpperCase()} window`,
      `Landmarks along planned corridor:`,
      landmarkLines,
    ]
      .join("\n")
      .slice(0, 8000);

    const instructions =
      mode === "extract"
        ? `Extract a concise plain-text timeline of the top 3-5 sights visible from the ${seatSide} window, including T+ timing and what visual cue to look for from 35,000 ft. No markdown or HTML.`
        : `Write a crisp, friendly offline window-seat spotting guide in plain text for a passenger on the ${seatSide} side. Highlight the best landmarks, timing after takeoff, and what shapes or colors to spot from cruising altitude. No HTML.`;

    const safeFlightSlug = flightNumber.replace(/[^A-Za-z0-9]/g, "") || "FLT";
    const safeUserSlug = session.user.id.replace(/[^A-Za-z0-9]/g, "").slice(0, 16) || "usr";
    const idempotencyKey = `ws:${safeUserSlug}:${safeFlightSlug}:${originCode}-${destinationCode}:${seatSide}:${mode}:${Math.floor(Date.now() / 60000)}`.slice(0, 256);

    const upstream = await fetch(aiUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${aiToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        operation: mode,
        input: inputText,
        instructions: instructions.slice(0, 400),
        maxOutputTokens: 360,
        idempotencyKey,
      }),
    });

    if (upstream.status === 403) {
      return NextResponse.json(
        {
          error: "AI Window-Seat Guides are currently disabled for this app.",
          code: "ai_disabled",
        },
        { status: 403 }
      );
    }

    if (upstream.status === 429) {
      let detailCode = "rate_limited";
      try {
        const errJson = await upstream.json();
        if (typeof errJson?.error === "string") detailCode = errJson.error;
        if (typeof errJson?.code === "string") detailCode = errJson.code;
      } catch {
        // ignore parse failure
      }
      return NextResponse.json(
        {
          error:
            detailCode === "quota_exceeded"
              ? "Your AI guide quota has been reached. Your offline map and built-in landmark notes remain available."
              : "Too many AI guide requests right now. Please wait a moment and try again.",
          code: detailCode,
        },
        { status: 429 }
      );
    }

    if (upstream.status === 503) {
      let detailCode = "unavailable";
      try {
        const errJson = await upstream.json();
        if (typeof errJson?.code === "string") detailCode = errJson.code;
      } catch {
        // ignore parse failure
      }
      return NextResponse.json(
        {
          error:
            detailCode === "platform_quota_exceeded"
              ? "AI service capacity is temporarily reached. Built-in landmark spotter tips remain available offline."
              : "AI Window-Seat Guide service is temporarily unavailable.",
          code: detailCode,
        },
        { status: 503 }
      );
    }

    if (!upstream.ok) {
      return NextResponse.json(
        {
          error: "Could not generate AI Window-Seat Guide right now.",
          code: "upstream_error",
        },
        { status: 502 }
      );
    }

    const data = await upstream.json();
    const output = typeof data?.output === "string" ? data.output.trim() : "";

    if (!output) {
      return NextResponse.json(
        { error: "AI guide returned an empty response.", code: "empty_output" },
        { status: 502 }
      );
    }

    return NextResponse.json({ output });
  } catch {
    return NextResponse.json(
      { error: "Unable to reach AI guide service.", code: "network_error" },
      { status: 503 }
    );
  }
}
