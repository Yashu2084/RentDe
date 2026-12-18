const crypto = require("node:crypto");
const bcrypt = require("bcryptjs");
const {
  MemberRole,
  NotificationChannel,
  NotificationType,
  Prisma,
} = require("@prisma/client");
const { prisma } = require("../config/database");
const {
  SESSION_COOKIE_NAME,
  SESSION_TTL_DAYS,
  getAuthSecret,
  isProduction,
} = require("../config/environment");
const { recordAuditLog } = require("./audit.service");
const { ServiceError } = require("../utils/api-response");

function hashPassword(plain) {
  return bcrypt.hash(plain, 12);
}

function verifyPassword(plain, hash) {
  return bcrypt.compare(plain, hash);
}

function generateSecureToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString("hex");
}

function hashToken(rawToken) {
  return crypto
    .createHmac("sha256", getAuthSecret())
    .update(rawToken)
    .digest("hex");
}

function slugifyWorkspace(name) {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  const suffix = crypto.randomBytes(4).toString("hex");
  return `${base || "workspace"}-${suffix}`;
}

const DEFAULT_NOTIFICATION_TEMPLATES = [
  {
    name: "Monthly Rent Due Reminder",
    type: NotificationType.RENT_DUE,
    channel: NotificationChannel.WHATSAPP,
    subject: "Monthly Rent Due",
    body: "Hello {{tenantName}}, your monthly rent of {{amount}} for {{propertyName}}, Unit {{unitNumber}}, is due on {{dueDate}}. Please complete the payment on time. Thank you.",
  },
  {
    name: "Rent Overdue Alert",
    type: NotificationType.RENT_OVERDUE,
    channel: NotificationChannel.EMAIL,
    subject: "Rent Payment Overdue — {{propertyName}} Unit {{unitNumber}}",
    body: "Dear {{tenantName}},\n\nYour rent invoice of {{amount}} for {{propertyName}}, Unit {{unitNumber}}, was due on {{dueDate}} and is currently overdue. Please clear the outstanding balance of {{outstandingAmount}} at the earliest.\n\nRegards,\n{{ownerName}}",
  },
  {
    name: "Payment Confirmation Receipt",
    type: NotificationType.PAYMENT_CONFIRMATION,
    channel: NotificationChannel.EMAIL,
    subject: "Payment Received — Receipt {{receiptNumber}}",
    body: "Dear {{tenantName}},\n\nWe have received your payment of {{amount}} on {{paymentDate}} via {{paymentMethod}} for {{propertyName}}, Unit {{unitNumber}}. Remaining balance: {{outstandingAmount}}.\n\nReceipt No: {{receiptNumber}}\n\nThank you,\n{{ownerName}}",
  },
  {
    name: "Rent Increase Notice",
    type: NotificationType.RENT_INCREASE,
    channel: NotificationChannel.EMAIL,
    subject: "Notice of Rent Revision — {{propertyName}} Unit {{unitNumber}}",
    body: "Dear {{tenantName}},\n\nPlease be informed that the monthly rent for {{propertyName}}, Unit {{unitNumber}}, will be revised from {{previousRent}} to {{revisedRent}} effective {{effectiveDate}}.\n\nReason: {{reason}}\n\nRegards,\n{{ownerName}}",
  },
  {
    name: "Rent Decrease Notice",
    type: NotificationType.RENT_DECREASE,
    channel: NotificationChannel.EMAIL,
    subject: "Notice of Rent Revision — {{propertyName}} Unit {{unitNumber}}",
    body: "Dear {{tenantName}},\n\nPlease be informed that the monthly rent for {{propertyName}}, Unit {{unitNumber}}, has been revised from {{previousRent}} to {{revisedRent}} effective {{effectiveDate}}.\n\nRegards,\n{{ownerName}}",
  },
  {
    name: "Agreement Expiry Reminder",
    type: NotificationType.AGREEMENT_EXPIRY,
    channel: NotificationChannel.IN_APP,
    subject: "Rental Agreement Expiring Soon",
    body: "Rental agreement for {{tenantName}} at {{propertyName}}, Unit {{unitNumber}}, expires on {{expiryDate}}.",
  },
];

async function createUserSession({
  userId,
  activeOrganizationId = null,
  userAgent = null,
  ipAddress = null,
}) {
  const rawToken = generateSecureToken(32);
  const hashedToken = hashToken(rawToken);
  const expires = new Date(
    Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000
  );

  let activeOrgId = activeOrganizationId;
  if (!activeOrgId) {
    const defaultMembership = await prisma.organizationMember.findFirst({
      where: { userId },
      orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
    });
    activeOrgId = defaultMembership?.organizationId ?? null;
  }

  const session = await prisma.session.create({
    data: {
      sessionToken: hashedToken,
      userId,
      activeOrganizationId: activeOrgId,
      expires,
      userAgent,
      ipAddress,
    },
  });

  return { rawToken, expires, session };
}

function setSessionCookie(res, rawToken, expires) {
  res.cookie(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: isProduction(),
    path: "/",
    expires,
  });
}

function clearSessionCookie(res) {
  res.cookie(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isProduction(),
    path: "/",
    maxAge: 0,
  });
}

async function getSessionFromToken(rawToken) {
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

async function registerOwnerAccount(input) {
  const email = input.email.trim().toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new ServiceError("An account with this email already exists", 409);
  }

  const passwordHash = await hashPassword(input.password);
  const workspaceName =
    input.organizationName?.trim() || `${input.name.trim()}'s Workspace`;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: input.name.trim(),
          email,
          phone: input.phone?.trim() || null,
          passwordHash,
        },
      });

      const organization = await tx.organization.create({
        data: {
          name: workspaceName,
          slug: slugifyWorkspace(workspaceName),
          country: "India",
          currency: "INR",
          timezone: "Asia/Kolkata",
          dateFormat: "DD/MM/YYYY",
          businessEmail: email,
          businessPhone: input.phone?.trim() || null,
        },
      });

      await tx.organizationMember.create({
        data: {
          organizationId: organization.id,
          userId: user.id,
          role: MemberRole.OWNER,
          isDefault: true,
        },
      });

      await tx.notificationTemplate.createMany({
        data: DEFAULT_NOTIFICATION_TEMPLATES.map((tpl) => ({
          organizationId: organization.id,
          name: tpl.name,
          type: tpl.type,
          channel: tpl.channel,
          subject: tpl.subject,
          body: tpl.body,
          isDefault: true,
          isActive: true,
        })),
      });

      await recordAuditLog(
        {
          organizationId: organization.id,
          userId: user.id,
          action: "OWNER_REGISTERED",
          entityType: "Organization",
          entityId: organization.id,
          summary: `Owner ${user.name} registered and created workspace ${organization.name}`,
        },
        tx
      );

      return { user, organization };
    });

    return {
      user: result.user,
      organization: result.organization,
    };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const target = error.meta?.target;
      const isEmailConflict =
        (Array.isArray(target) && target.includes("email")) ||
        (typeof target === "string" && target.includes("email"));
      if (isEmailConflict) {
        throw new ServiceError("An account with this email already exists", 409);
      }
    }
    throw error;
  }
}

async function authenticateOwner(emailInput, password) {
  const email = emailInput.trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.passwordHash) {
    throw new ServiceError("Invalid email or password", 401);
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    throw new ServiceError("Invalid email or password", 401);
  }

  return user;
}

async function verifyEmailToken(rawToken) {
  const hashed = hashToken(rawToken);
  const record = await prisma.verificationToken.findUnique({
    where: { token: hashed },
  });

  if (
    !record ||
    record.purpose !== "EMAIL_VERIFY" ||
    record.expires <= new Date()
  ) {
    throw new ServiceError("Verification link is invalid or expired", 400);
  }

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { email: record.identifier },
      data: { emailVerified: new Date() },
    });
    await tx.verificationToken.delete({ where: { token: hashed } });
  });

  return { email: record.identifier };
}

async function createPasswordResetToken(emailInput) {
  const email = emailInput.trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    return null;
  }

  const rawToken = generateSecureToken(24);
  const hashed = hashToken(rawToken);

  await prisma.verificationToken.deleteMany({
    where: { identifier: email, purpose: "PASSWORD_RESET" },
  });

  await prisma.verificationToken.create({
    data: {
      identifier: email,
      token: hashed,
      purpose: "PASSWORD_RESET",
      expires: new Date(Date.now() + 60 * 60 * 1000),
    },
  });

  return { user, rawToken };
}

async function resetPasswordWithToken(rawToken, newPassword) {
  const hashed = hashToken(rawToken);
  const record = await prisma.verificationToken.findUnique({
    where: { token: hashed },
  });

  if (
    !record ||
    record.purpose !== "PASSWORD_RESET" ||
    record.expires <= new Date()
  ) {
    throw new ServiceError("Reset token is invalid or expired", 400);
  }

  const passwordHash = await hashPassword(newPassword);

  await prisma.$transaction(async (tx) => {
    const user = await tx.user.update({
      where: { email: record.identifier },
      data: { passwordHash },
    });
    await tx.session.deleteMany({ where: { userId: user.id } });
    await tx.verificationToken.delete({ where: { token: hashed } });
  });

  return { email: record.identifier };
}

async function changeOwnerPassword({
  userId,
  currentSessionId,
  currentPassword,
  newPassword,
}) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !user.passwordHash) {
    throw new ServiceError("Account not found", 404);
  }

  const matches = await verifyPassword(currentPassword, user.passwordHash);
  if (!matches) {
    throw new ServiceError("Current password is incorrect", 400);
  }

  const newHash = await hashPassword(newPassword);
  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: user.id },
      data: { passwordHash: newHash },
    });
    await tx.session.deleteMany({
      where: {
        userId: user.id,
        id: { not: currentSessionId },
      },
    });
  });
}

module.exports = {
  DEFAULT_NOTIFICATION_TEMPLATES,
  hashPassword,
  verifyPassword,
  generateSecureToken,
  hashToken,
  createUserSession,
  setSessionCookie,
  clearSessionCookie,
  getSessionFromToken,
  registerOwnerAccount,
  authenticateOwner,
  verifyEmailToken,
  createPasswordResetToken,
  resetPasswordWithToken,
  changeOwnerPassword,
};
