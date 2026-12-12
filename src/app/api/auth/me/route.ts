import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { changePasswordSchema, updateProfileSchema } from "@/lib/validations/auth";
import { changeOwnerPassword } from "@/services/auth.service";
import { handleApiError } from "@/lib/utils/api-response";

export async function GET() {
  try {
    const ctx = await requireApiAuth();
    return NextResponse.json(
      {
        user: ctx.user,
        organization: ctx.organization,
        role: ctx.role,
      },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const ctx = await requireApiAuth();
    const body = await req.json();

    if (body.action === "change_password") {
      const parsed = changePasswordSchema.parse(body);
      await changeOwnerPassword({
        userId: ctx.user.id,
        currentSessionId: ctx.sessionId,
        currentPassword: parsed.currentPassword,
        newPassword: parsed.newPassword,
      });
      return NextResponse.json({ message: "Password updated successfully." });
    }

    const parsed = updateProfileSchema.parse(body);
    const updated = await prisma.user.update({
      where: { id: ctx.user.id },
      data: {
        name: parsed.name,
        phone: parsed.phone ?? null,
      },
      select: { id: true, name: true, email: true, phone: true, emailVerified: true },
    });

    return NextResponse.json({ user: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
