import { NextRequest, NextResponse } from "next/server";
import { forgotPasswordSchema } from "@/lib/validations/auth";
import { createPasswordResetToken } from "@/services/auth.service";
import { handleApiError } from "@/lib/utils/api-response";
import { checkRateLimit, getClientIp } from "@/lib/utils/rate-limit";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`forgot:${ip}`, 8, 15 * 60 * 1000);
    if (!rl.allowed) {
      const retryAfter = Math.max(1, Math.ceil((rl.resetAt - Date.now()) / 1000));
      return NextResponse.json(
        { error: "Too many reset requests. Please try again later." },
        { status: 429, headers: { "Retry-After": String(retryAfter) } }
      );
    }

    const body = await req.json();
    const parsed = forgotPasswordSchema.parse(body);
    const created = await createPasswordResetToken(parsed.email);

    // Always return uniform success message to prevent email enumeration
    return NextResponse.json({
      message:
        "If an account exists for that email, password reset instructions have been prepared.",
      devResetPath:
        created && process.env.NODE_ENV !== "production" && !process.env.RESEND_API_KEY
          ? `/reset-password?token=${created.rawToken}`
          : undefined,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
