import { NextRequest, NextResponse } from "next/server";
import { resetPasswordSchema } from "@/lib/validations/auth";
import { resetPasswordWithToken } from "@/services/auth.service";
import { handleApiError } from "@/lib/utils/api-response";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = resetPasswordSchema.parse(body);
    await resetPasswordWithToken(parsed.token, parsed.password);
    return NextResponse.json({ message: "Password has been reset successfully." });
  } catch (error) {
    return handleApiError(error);
  }
}
