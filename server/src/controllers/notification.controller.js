const { prisma } = require("../config/database");
const {
  sendNotificationSchema,
  updateTemplateSchema,
} = require("../validators/operations.validator");
const {
  listNotificationsAndTemplates,
  createAndDispatchNotification,
} = require("../services/notification.service");
const { ServiceError } = require("../utils/api-response");

async function getNotifications(req, res, next) {
  try {
    const ctx = req.auth;
    const data = await listNotificationsAndTemplates(ctx.organization.id);
    return res.json(data);
  } catch (err) {
    return next(err);
  }
}

async function sendNotification(req, res, next) {
  try {
    const ctx = req.auth;
    const parsed = sendNotificationSchema.parse(req.body);
    const notification = await createAndDispatchNotification({
      organizationId: ctx.organization.id,
      userId: ctx.user.id,
      tenantId: parsed.tenantId ?? null,
      tenancyId: parsed.tenancyId ?? null,
      type: parsed.type,
      channel: parsed.channel,
      recipientName: parsed.recipientName,
      recipientAddress: parsed.recipientAddress ?? null,
      subject: parsed.subject ?? null,
      message: parsed.message,
      scheduledFor: parsed.scheduledFor ? new Date(parsed.scheduledFor) : null,
    });
    return res.status(201).json({ notification });
  } catch (err) {
    return next(err);
  }
}

async function markNotificationsRead(req, res, next) {
  try {
    const ctx = req.auth;
    const body = req.body || {};
    if (body.markAllRead) {
      await prisma.notification.updateMany({
        where: { organizationId: ctx.organization.id, isRead: false },
        data: { isRead: true },
      });
      return res.json({ ok: true });
    }
    if (body.id) {
      await prisma.notification.updateMany({
        where: { id: body.id, organizationId: ctx.organization.id },
        data: { isRead: true },
      });
    }
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
}

async function patchTemplate(req, res, next) {
  try {
    const ctx = req.auth;
    const parsed = updateTemplateSchema.parse(req.body);
    const existing = await prisma.notificationTemplate.findFirst({
      where: { id: parsed.id, organizationId: ctx.organization.id },
    });
    if (!existing) throw new ServiceError("Template not found", 404);

    const template = await prisma.notificationTemplate.update({
      where: { id: existing.id },
      data: {
        subject: parsed.subject ?? existing.subject,
        body: parsed.body,
        ...(parsed.isActive !== undefined ? { isActive: parsed.isActive } : {}),
      },
    });
    return res.json({ template });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getNotifications,
  sendNotification,
  markNotificationsRead,
  patchTemplate,
};
