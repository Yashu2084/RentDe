import { NextRequest, NextResponse } from "next/server";
import { resetPasswordSchema } from "@/lib/validations/auth";
import { resetPasswordWithToken } from "@/services/auth.service";
import { handleApiError } from "@/lib/utils/api-response";
import { checkRateLimit, getClientIp } from "@/lib/utils/rate-limit";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`reset:${ip}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) {
      const retryAfter = Math.max(1, Math.ceil((rl.resetAt - Date.now()) / 1000));
      return NextResponse.json(
        { error: "Too many password reset attempts. Please try again later." },
        { status: 429, headers: { "Retry-After": String(retryAfter) } }
      );
    }

    const body = await req.json();
    const parsed = resetPasswordSchema.parse(body);
    await resetPasswordWithToken(parsed.token, parsed.password);
    return NextResponse.json({ message: "Password has been reset successfully." });
  } catch (error) {
    return handleApiError(error);
  }
}
