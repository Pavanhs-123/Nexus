import { NextResponse } from "next/server";

export const runtime = "nodejs";

function isConfigured() {
  return Boolean(
    process.env.DATABASE_URL &&
      process.env.BETTER_AUTH_SECRET &&
      process.env.BETTER_AUTH_URL,
  );
}

async function handler(request: Request) {
  if (!isConfigured()) {
    return NextResponse.json(
      { error: "Authentication is not configured. Add the required environment variables first." },
      { status: 503 },
    );
  }

  const { auth } = await import("@/lib/auth");
  return auth.handler(request);
}

export { handler as GET, handler as POST };
