import { NextRequest, NextResponse } from "next/server";
import { registerSchema } from "@/lib/validations/auth";
import { registerOwnerAccount } from "@/services/auth.service";
import { createUserSession, setSessionCookie } from "@/lib/auth";
import { handleApiError } from "@/lib/utils/api-response";
import { checkRateLimit } from "@/lib/utils/rate-limit";

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") ?? "local";
    const rl = checkRateLimit(`register:${ip}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many registration attempts. Please try again later." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = registerSchema.parse(body);

    const { user, organization, verificationToken } = await registerOwnerAccount(parsed);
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
        verificationNotice:
          process.env.RESEND_API_KEY
            ? "Verification email sent."
            : "Email verification link generated (email provider not configured in this environment).",
        devVerificationPath:
          process.env.NODE_ENV !== "production" && !process.env.RESEND_API_KEY
            ? `/api/auth/verify-email?token=${verificationToken}`
            : undefined,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
