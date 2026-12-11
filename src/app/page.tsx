import { getServerSession } from "@/lib/auth/server";
import { isAeroApiConfigured } from "@/lib/flight/aeroapi";
import { WindowSeatApp } from "@/components/WindowSeatApp";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await getServerSession();
  const aeroApiConfigured = isAeroApiConfigured();
  return (
    <WindowSeatApp
      initialUser={session?.user ?? null}
      initialAeroApiConfigured={aeroApiConfigured}
    />
  );
}
