import { getServerSession } from "@/lib/auth/server";
import { WindowSeatApp } from "@/components/WindowSeatApp";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await getServerSession();
  return <WindowSeatApp initialUser={session?.user ?? null} />;
}
