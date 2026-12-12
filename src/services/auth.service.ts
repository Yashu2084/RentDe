import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";
import {
  generateSecureToken,
  hashPassword,
  hashToken,
  verifyPassword,
} from "@/lib/auth";
import { recordAuditLog } from "@/services/audit.service";
import { ServiceError } from "@/lib/utils/api-response";
import { MemberRole, NotificationChannel, NotificationType, Prisma } from "@prisma/client";

function slugifyWorkspace(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  const suffix = crypto.randomBytes(4).toString("hex");
  return `${base || "workspace"}-${suffix}`;
}

export const DEFAULT_NOTIFICATION_TEMPLATES: Array<{
  name: string;
  type: NotificationType;
  channel: NotificationChannel;
  subject: string;
  body: string;
}> = [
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

export async function registerOwnerAccount(input: {
  name: string;
  email: string;
  password: string;
  organizationName?: string;
  phone?: string;
}) {
  const email = input.email.trim().toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new ServiceError("An account with this email already exists", 409);
  }

  const passwordHash = await hashPassword(input.password);
  const workspaceName = input.organizationName?.trim() || `${input.name.trim()}'s Workspace`;

  let result: { user: Awaited<ReturnType<typeof prisma.user.create>>; organization: Awaited<ReturnType<typeof prisma.organization.create>> };
  try {
    result = await prisma.$transaction(async (tx) => {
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

      await tx.verificationToken.create({
        data: {
          identifier: email,
          token: hashedVerifyToken,
          purpose: "EMAIL_VERIFY",
          expires: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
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
}

export async function authenticateOwner(emailInput: string, password: string) {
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

export async function verifyEmailToken(rawToken: string) {
  const hashed = hashToken(rawToken);
  const record = await prisma.verificationToken.findUnique({
    where: { token: hashed },
  });

  if (!record || record.purpose !== "EMAIL_VERIFY" || record.expires <= new Date()) {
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

export async function createPasswordResetToken(emailInput: string) {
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

export async function resetPasswordWithToken(rawToken: string, newPassword: string) {
  const hashed = hashToken(rawToken);
  const record = await prisma.verificationToken.findUnique({
    where: { token: hashed },
  });

  if (!record || record.purpose !== "PASSWORD_RESET" || record.expires <= new Date()) {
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

export async function changeOwnerPassword(params: {
  userId: string;
  currentSessionId: string;
  currentPassword: string;
  newPassword: string;
}) {
  const user = await prisma.user.findUnique({ where: { id: params.userId } });
  if (!user || !user.passwordHash) {
    throw new ServiceError("Account not found", 404);
  }

  const matches = await verifyPassword(params.currentPassword, user.passwordHash);
  if (!matches) {
    throw new ServiceError("Current password is incorrect", 400);
  }

  const newHash = await hashPassword(params.newPassword);
  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: user.id },
      data: { passwordHash: newHash },
    });
    await tx.session.deleteMany({
      where: {
        userId: user.id,
        id: { not: params.currentSessionId },
      },
    });
  });
}
