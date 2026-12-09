import { NextRequest, NextResponse } from "next/server";
import { verifyEmailToken } from "@/services/auth.service";
import { handleApiError } from "@/lib/utils/api-response";

export async function GET(req: NextRequest) {
  try {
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
