import { NextRequest, NextResponse } from "next/server";
import { verifyEmailToken } from "@/services/auth.service";
import { handleApiError } from "@/lib/utils/api-response";
import { checkRateLimit, getClientIp } from "@/lib/utils/rate-limit";

export async function GET(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`verify:${ip}`, 20, 15 * 60 * 1000);
    if (!rl.allowed) {
      const retryAfter = Math.max(1, Math.ceil((rl.resetAt - Date.now()) / 1000));
      return NextResponse.json(
        { error: "Too many verification attempts. Please try again later." },
        { status: 429, headers: { "Retry-After": String(retryAfter) } }
      );
    }

    const token = req.nextUrl.searchParams.get("token");
    if (!token) {
      return NextResponse.json({ error: "Missing verification token" }, { status: 400 });
    }
    const result = await verifyEmailToken(token);
    return NextResponse.json({ verified: true, email: result.email });
  } catch (error) {
    return handleApiError(error);
  }
}
