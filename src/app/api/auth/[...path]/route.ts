import { NextResponse } from "next/server";
import { getAuth, isNeonAuthConfigured } from "@/lib/auth/server";

type RouteContext = {
  params: Promise<{ path: string[] }>;
};

function unconfiguredResponse() {
  return NextResponse.json(
    { error: "Authentication service is not configured." },
    { status: 503 }
  );
}

export async function GET(request: Request, context: RouteContext) {
  if (!isNeonAuthConfigured()) return unconfiguredResponse();
  return getAuth().handler().GET(request, context);
}

export async function POST(request: Request, context: RouteContext) {
  if (!isNeonAuthConfigured()) return unconfiguredResponse();
  return getAuth().handler().POST(request, context);
}

export async function PUT(request: Request, context: RouteContext) {
  if (!isNeonAuthConfigured()) return unconfiguredResponse();
  return getAuth().handler().PUT(request, context);
}

export async function DELETE(request: Request, context: RouteContext) {
  if (!isNeonAuthConfigured()) return unconfiguredResponse();
  return getAuth().handler().DELETE(request, context);
}

export async function PATCH(request: Request, context: RouteContext) {
  if (!isNeonAuthConfigured()) return unconfiguredResponse();
  return getAuth().handler().PATCH(request, context);
}
