import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { MemberRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { hasPermission, type Permission } from "@/lib/permissions";

export const SESSION_COOKIE_NAME = "rentde_session";
const SESSION_TTL_DAYS = 14;

export interface AuthContext {
  sessionId: string;
  user: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    emailVerified: Date | null;
  };
  organization: {
    id: string;
    name: string;
    slug: string;
    currency: string;
    timezone: string;
    dateFormat: string;
    isDemo: boolean;
  };
  role: MemberRole;
}

export class AuthorizationError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 401) {
    super(message);
    this.name = "AuthorizationError";
    this.statusCode = statusCode;
  }
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 12);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export function generateSecureToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("hex");
}

const DEV_FALLBACK_AUTH_SECRET = "rentde-dev-fallback-secret";

export function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET?.trim();
  if (secret && secret.length >= 16) {
    return secret;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "AUTH_SECRET environment variable must be set (at least 16 characters) in production."
    );
  }
  return secret || DEV_FALLBACK_AUTH_SECRET;
}

export function hashToken(rawToken: string): string {
  return crypto.createHmac("sha256", getAuthSecret()).update(rawToken).digest("hex");
}

export async function createUserSession(params: {
  userId: string;
  activeOrganizationId?: string | null;
  userAgent?: string | null;
  ipAddress?: string | null;
}) {
  const rawToken = generateSecureToken(32);
  const hashedToken = hashToken(rawToken);
  const expires = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);

  let activeOrgId = params.activeOrganizationId ?? null;
  if (!activeOrgId) {
    const defaultMembership = await prisma.organizationMember.findFirst({
      where: { userId: params.userId },
      orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
    });
    activeOrgId = defaultMembership?.organizationId ?? null;
  }

  const session = await prisma.session.create({
    data: {
      sessionToken: hashedToken,
      userId: params.userId,
      activeOrganizationId: activeOrgId,
      expires,
      userAgent: params.userAgent ?? null,
      ipAddress: params.ipAddress ?? null,
    },
  });

  return { rawToken, expires, session };
}

export async function setSessionCookie(rawToken: string, expires: Date) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getSessionFromToken(rawToken: string | undefined | null): Promise<AuthContext | null> {
  if (!rawToken) return null;
  const hashedToken = hashToken(rawToken);

  const session = await prisma.session.findUnique({
    where: { sessionToken: hashedToken },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          emailVerified: true,
        },
      },
    },
  });

  if (!session || session.expires <= new Date()) {
    if (session) {
      await prisma.session.delete({ where: { id: session.id } }).catch(() => {});
    }
    return null;
  }

  const membership = session.activeOrganizationId
    ? await prisma.organizationMember.findUnique({
        where: {
          organizationId_userId: {
            organizationId: session.activeOrganizationId,
            userId: session.userId,
          },
        },
        include: { organization: true },
      })
    : await prisma.organizationMember.findFirst({
        where: { userId: session.userId },
        orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
        include: { organization: true },
      });

  if (!membership) {
    return null;
  }

  return {
    sessionId: session.id,
    user: session.user,
    organization: {
      id: membership.organization.id,
      name: membership.organization.name,
      slug: membership.organization.slug,
      currency: membership.organization.currency,
      timezone: membership.organization.timezone,
      dateFormat: membership.organization.dateFormat,
      isDemo: membership.organization.isDemo,
    },
    role: membership.role,
  };
}

export async function getCurrentAuth(): Promise<AuthContext | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return getSessionFromToken(rawToken);
}

export async function requirePageAuth(): Promise<AuthContext> {
  const ctx = await getCurrentAuth();
  if (!ctx) {
    redirect("/login");
  }
  return ctx;
}

export async function requireApiAuth(requiredPermission?: Permission): Promise<AuthContext> {
  const ctx = await getCurrentAuth();
  if (!ctx) {
    throw new AuthorizationError("Authentication required", 401);
  }
  if (requiredPermission && !hasPermission(ctx.role, requiredPermission)) {
    throw new AuthorizationError("Insufficient permissions for this action", 403);
  }
  return ctx;
}
