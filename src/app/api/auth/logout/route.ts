import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { clearSessionCookie, hashToken, SESSION_COOKIE_NAME } from "@/lib/auth";

export async function POST() {
  try {
    const cookieStore = await cookies();
    const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (rawToken) {
      await prisma.session
        .deleteMany({ where: { sessionToken: hashToken(rawToken) } })
        .catch(() => {});
    }
    await clearSessionCookie();
    return NextResponse.json({ ok: true });
  } catch {
    await clearSessionCookie();
    return NextResponse.json({ ok: true });
  }
}
