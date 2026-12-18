const { prisma } = require("../config/database");

async function recordAuditLog(input, tx) {
  const db = tx || prisma;
  return db.auditLog.create({
    data: {
      organizationId: input.organizationId,
      userId: input.userId ?? null,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      summary: input.summary,
      metadata: input.metadata ?? undefined,
      ipAddress: input.ipAddress ?? null,
    },
  });
}

module.exports = {
  recordAuditLog,
};
