import { NextRequest, NextResponse } from "next/server";
import { ensureDatabaseAvailable } from "@/lib/prisma";
import { registerSchema } from "@/lib/validations/auth";
import { registerOwnerAccount } from "@/services/auth.service";
import { createUserSession, setSessionCookie } from "@/lib/auth";
import { handleApiError } from "@/lib/utils/api-response";
import { checkRateLimit, getClientIp } from "@/lib/utils/rate-limit";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`register:${ip}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) {
      const retryAfter = Math.max(1, Math.ceil((rl.resetAt - Date.now()) / 1000));
      return NextResponse.json(
        { error: "Too many registration attempts. Please try again later." },
        { status: 429, headers: { "Retry-After": String(retryAfter) } }
      );
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body" },
        { status: 400 }
      );
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { error: "Request body must be a JSON object" },
        { status: 400 }
      );
    }

    const parsed = registerSchema.parse(body);

    await ensureDatabaseAvailable();

    const { user, organization } = await registerOwnerAccount(parsed);
    const { rawToken, expires } = await createUserSession({
      userId: user.id,
      activeOrganizationId: organization.id,
      userAgent: req.headers.get("user-agent"),
      ipAddress: ip,
    });
    await setSessionCookie(rawToken, expires);

    return NextResponse.json(
      {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
        },
        organization: {
          id: organization.id,
          name: organization.name,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
