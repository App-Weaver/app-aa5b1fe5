import "server-only";
import { createNeonAuth } from "@neondatabase/auth/next/server";

type NeonAuthInstance = ReturnType<typeof createNeonAuth>;

let cachedAuth: NeonAuthInstance | null = null;

export function isNeonAuthConfigured(): boolean {
  const baseUrl = process.env.NEON_AUTH_BASE_URL;
  const secret = process.env.NEON_AUTH_COOKIE_SECRET;
  return Boolean(baseUrl && secret && secret.length >= 32);
}

export function getAuth(): NeonAuthInstance {
  if (cachedAuth) return cachedAuth;

  const baseUrl = process.env.NEON_AUTH_BASE_URL;
  const secret = process.env.NEON_AUTH_COOKIE_SECRET;

  if (!baseUrl || !secret) {
    throw new Error("Neon Auth environment variables are not configured.");
  }

  cachedAuth = createNeonAuth({
    baseUrl,
    cookies: {
      secret,
      sessionDataTtl: 300,
    },
  });

  return cachedAuth;
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  image?: string | null;
}

export async function getServerSession(): Promise<{
  user: AuthenticatedUser;
} | null> {
  if (!isNeonAuthConfigured()) {
    return null;
  }

  try {
    const auth = getAuth();
    const { data } = await auth.getSession();
    if (!data?.user?.id) {
      return null;
    }
    return {
      user: {
        id: data.user.id,
        email: data.user.email ?? "",
        name: data.user.name ?? data.user.email?.split("@")[0] ?? "Traveler",
        image: data.user.image ?? null,
      },
    };
  } catch {
    return null;
  }
}
