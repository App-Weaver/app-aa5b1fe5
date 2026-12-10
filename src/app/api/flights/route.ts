import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getServerSession } from "@/lib/auth/server";
import { ensureSchema, getSql, isDatabaseConfigured } from "@/db";

export interface SavedFlightRow {
  id: string;
  user_id: string;
  flight_number: string;
  airline_name: string;
  origin_code: string;
  origin_name: string;
  origin_lat: number;
  origin_lng: number;
  destination_code: string;
  destination_name: string;
  destination_lat: number;
  destination_lng: number;
  duration_minutes: number;
  distance_km: number;
  seat_side: string;
  departure_iso: string | null;
  ai_brief: string | null;
  instance_id: string | null;
  created_at: string;
  updated_at: string;
}

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured." },
      { status: 503 }
    );
  }

  try {
    await ensureSchema();
    const sql = getSql();
    const rows = (await sql`
      SELECT * FROM public.saved_flights
      WHERE user_id = ${session.user.id}
      ORDER BY updated_at DESC
      LIMIT 30
    `) as SavedFlightRow[];

    return NextResponse.json({ flights: rows });
  } catch (err) {
    console.error("Failed to list saved flights:", err);
    return NextResponse.json(
      { error: "Failed to load saved flights." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured." },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const flightNumber = String(body.flightNumber ?? "").trim().toUpperCase().slice(0, 16);
    const airlineName = String(body.airlineName ?? "").trim().slice(0, 80);
    const originCode = String(body.originCode ?? "").trim().toUpperCase().slice(0, 4);
    const originName = String(body.originName ?? "").trim().slice(0, 100);
    const originLat = Number(body.originLat);
    const originLng = Number(body.originLng);
    const destinationCode = String(body.destinationCode ?? "").trim().toUpperCase().slice(0, 4);
    const destinationName = String(body.destinationName ?? "").trim().slice(0, 100);
    const destinationLat = Number(body.destinationLat);
    const destinationLng = Number(body.destinationLng);
    const durationMinutes = Math.max(20, Math.min(1440, Math.round(Number(body.durationMinutes) || 180)));
    const distanceKm = Math.max(50, Math.min(20000, Math.round(Number(body.distanceKm) || 1000)));
    const seatSide = body.seatSide === "right" ? "right" : "left";
    const departureIso = typeof body.departureIso === "string" ? body.departureIso.slice(0, 40) : null;
    const aiBrief = typeof body.aiBrief === "string" ? body.aiBrief.slice(0, 4000) : null;
    const instanceId = typeof body.instanceId === "string" ? body.instanceId.slice(0, 120) : null;

    if (
      !flightNumber ||
      !originCode ||
      !destinationCode ||
      !Number.isFinite(originLat) ||
      !Number.isFinite(originLng) ||
      !Number.isFinite(destinationLat) ||
      !Number.isFinite(destinationLng)
    ) {
      return NextResponse.json(
        { error: "Invalid flight data." },
        { status: 400 }
      );
    }

    await ensureSchema();
    const sql = getSql();
    const id = randomUUID();

    const rows = (await sql`
      INSERT INTO public.saved_flights (
        id, user_id, flight_number, airline_name,
        origin_code, origin_name, origin_lat, origin_lng,
        destination_code, destination_name, destination_lat, destination_lng,
        duration_minutes, distance_km, seat_side, departure_iso, ai_brief, instance_id
      ) VALUES (
        ${id}, ${session.user.id}, ${flightNumber}, ${airlineName || "Commercial Flight"},
        ${originCode}, ${originName || originCode}, ${originLat}, ${originLng},
        ${destinationCode}, ${destinationName || destinationCode}, ${destinationLat}, ${destinationLng},
        ${durationMinutes}, ${distanceKm}, ${seatSide}, ${departureIso}, ${aiBrief}, ${instanceId}
      )
      RETURNING *
    `) as SavedFlightRow[];

    return NextResponse.json({ flight: rows[0] }, { status: 201 });
  } catch (err) {
    console.error("Failed to save flight:", err);
    return NextResponse.json(
      { error: "Failed to save flight." },
      { status: 500 }
    );
  }
}
