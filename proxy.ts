import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getIronSession } from "iron-session";
import { sessionOptions, type SessionData } from "@/lib/auth/session";

/**
 * Optimistic edge-layer gate only (Next 16 renamed middleware.ts -> proxy.ts,
 * see node_modules/next/dist/docs/.../file-conventions/proxy.md). This just
 * checks the cookie decrypts and marks isAdmin — the real authorization
 * re-check happens server-side in app/admin/(protected)/layout.tsx, per
 * Next's own guidance not to rely on Proxy as the sole auth boundary.
 */
export async function proxy(request: NextRequest) {
  const response = NextResponse.next();
  const session = await getIronSession<SessionData>(request, response, sessionOptions);

  if (!session.isAdmin) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }

  return response;
}

export const config = {
  matcher: ["/admin/((?!login|forgot-password|reset-password).*)"],
};
