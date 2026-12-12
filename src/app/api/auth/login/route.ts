import { NextRequest, NextResponse } from "next/server";
import { loginSchema } from "@/lib/validations/auth";
import { authenticateOwner } from "@/services/auth.service";
import { createUserSession, setSessionCookie } from "@/lib/auth";
import { handleApiError } from "@/lib/utils/api-response";
import {
  checkRateLimit,
  clearRateLimit,
  getClientIp,
} from "@/lib/utils/rate-limit";

function rateLimitResponse(resetAt: number, message: string) {
  const retryAfter = Math.max(1, Math.ceil((resetAt - Date.now()) / 1000));
  return NextResponse.json(
    { error: message },
    { status: 429, headers: { "Retry-After": String(retryAfter) } }
  );
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const ipLimit = checkRateLimit(`login:ip:${ip}`, 20, 15 * 60 * 1000);
    if (!ipLimit.allowed) {
      return rateLimitResponse(
        ipLimit.resetAt,
        "Too many login attempts. Please wait 15 minutes."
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

    const parsed = loginSchema.parse(body);

    const accountLimit = checkRateLimit(
      `login:acct:${parsed.email}`,
      10,
      15 * 60 * 1000
    );
    if (!accountLimit.allowed) {
      return rateLimitResponse(
        accountLimit.resetAt,
        "Too many failed attempts for this account. Please wait 15 minutes."
      );
    }

    const user = await authenticateOwner(parsed.email, parsed.password);
    clearRateLimit(`login:acct:${parsed.email}`);

    const { rawToken, expires } = await createUserSession({
      userId: user.id,
      userAgent: req.headers.get("user-agent"),
      ipAddress: ip,
    });
    await setSessionCookie(rawToken, expires);

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
