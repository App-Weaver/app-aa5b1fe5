import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth/server";
import { ensureSchema, getSql, isDatabaseConfigured } from "@/db";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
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
    const { id } = await context.params;
    const body = await request.json();
    const seatSide = body.seatSide === "right" ? "right" : body.seatSide === "left" ? "left" : undefined;
    const departureIso = typeof body.departureIso === "string" ? body.departureIso.slice(0, 40) : undefined;
    const aiBrief = typeof body.aiBrief === "string" ? body.aiBrief.slice(0, 4000) : undefined;

    await ensureSchema();
    const sql = getSql();

    const rows = await sql`
      UPDATE public.saved_flights
      SET
        seat_side = COALESCE(${seatSide ?? null}, seat_side),
        departure_iso = COALESCE(${departureIso ?? null}, departure_iso),
        ai_brief = COALESCE(${aiBrief ?? null}, ai_brief),
        updated_at = NOW()
      WHERE id = ${id} AND user_id = ${session.user.id}
      RETURNING *
    `;

    if (!rows.length) {
      return NextResponse.json({ error: "Flight not found." }, { status: 404 });
    }

    return NextResponse.json({ flight: rows[0] });
  } catch (err) {
    console.error("Failed to update flight:", err);
    return NextResponse.json(
      { error: "Failed to update flight." },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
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
    const { id } = await context.params;
    await ensureSchema();
    const sql = getSql();

    const rows = await sql`
      DELETE FROM public.saved_flights
      WHERE id = ${id} AND user_id = ${session.user.id}
      RETURNING id
    `;

    if (!rows.length) {
      return NextResponse.json({ error: "Flight not found." }, { status: 404 });
    }

    return NextResponse.json({ deleted: true, id });
  } catch (err) {
    console.error("Failed to delete flight:", err);
    return NextResponse.json(
      { error: "Failed to delete flight." },
      { status: 500 }
    );
  }
}
