const { MaintenanceStatus } = require("@prisma/client");
const { prisma } = require("../config/database");
const { ServiceError } = require("../utils/api-response");
const { recordAuditLog } = require("./audit.service");
const { decimalToNumber, roundMoney, sumMoney } = require("../utils/money");

async function createMaintenanceRequest(organizationId, userId, input) {
  const property = await prisma.property.findFirst({
    where: { id: input.propertyId, organizationId },
  });
  if (!property) throw new ServiceError("Property not found", 404);

  if (input.unitId) {
    const unit = await prisma.unit.findFirst({
      where: { id: input.unitId, propertyId: property.id, organizationId },
    });
    if (!unit) throw new ServiceError("Unit not found for property", 404);
  }

  return prisma.$transaction(async (tx) => {
    const ticket = await tx.maintenanceRequest.create({
      data: {
        organizationId,
        propertyId: property.id,
        unitId: input.unitId ?? null,
        title: input.title.trim(),
        description: input.description.trim(),
        priority: input.priority,
        status: MaintenanceStatus.OPEN,
        assignedTo: input.assignedTo?.trim() || null,
        estimatedCost:
          input.estimatedCost !== undefined && input.estimatedCost !== null
            ? roundMoney(input.estimatedCost)
            : null,
      },
    });

    await recordAuditLog(
      {
        organizationId,
        userId,
        action: "MAINTENANCE_CREATED",
        entityType: "MaintenanceRequest",
        entityId: ticket.id,
        summary: `Logged ${ticket.priority} maintenance ticket: ${ticket.title} (${property.name})`,
      },
      tx
    );

    return ticket;
  });
}

async function updateMaintenanceStatus(organizationId, ticketId, userId, input) {
  const ticket = await prisma.maintenanceRequest.findFirst({
    where: { id: ticketId, organizationId },
  });
  if (!ticket) throw new ServiceError("Maintenance request not found", 404);

  const isResolved =
    input.status === MaintenanceStatus.RESOLVED ||
    input.status === MaintenanceStatus.CLOSED;

  return prisma.$transaction(async (tx) => {
    const updated = await tx.maintenanceRequest.update({
      where: { id: ticket.id },
      data: {
        status: input.status,
        ...(input.assignedTo !== undefined
          ? { assignedTo: input.assignedTo }
          : {}),
        ...(input.actualCost !== undefined && input.actualCost !== null
          ? { actualCost: roundMoney(input.actualCost) }
          : {}),
        ...(input.notes !== undefined ? { notes: input.notes } : {}),
        ...(isResolved && !ticket.resolvedAt ? { resolvedAt: new Date() } : {}),
      },
    });

    await recordAuditLog(
      {
        organizationId,
        userId,
        action: "MAINTENANCE_UPDATED",
        entityType: "MaintenanceRequest",
        entityId: ticket.id,
        summary: `Updated maintenance ticket "${ticket.title}" to ${input.status}`,
      },
      tx
    );

    return updated;
  });
}

async function listMaintenanceRequests(organizationId, filters = {}) {
  return prisma.maintenanceRequest.findMany({
    where: {
      organizationId,
      ...(filters?.status && filters.status !== "ALL"
        ? { status: filters.status }
        : {}),
      ...(filters?.propertyId && filters.propertyId !== "ALL"
        ? { propertyId: filters.propertyId }
        : {}),
    },
    include: {
      property: { select: { id: true, name: true } },
      unit: { select: { id: true, unitNumber: true } },
    },
    orderBy: [{ createdAt: "desc" }],
  });
}

async function createExpense(organizationId, userId, input) {
  const property = await prisma.property.findFirst({
    where: { id: input.propertyId, organizationId },
  });
  if (!property) throw new ServiceError("Property not found", 404);

  const amount = roundMoney(input.amount);
  const expenseDate = new Date(input.expenseDate);
  if (Number.isNaN(expenseDate.getTime())) {
    throw new ServiceError("Invalid expense date", 400);
  }

  return prisma.$transaction(async (tx) => {
    const expense = await tx.expense.create({
      data: {
        organizationId,
        propertyId: property.id,
        category: input.category,
        amount,
        expenseDate,
        vendorName: input.vendorName?.trim() || null,
        description: input.description.trim(),
        receiptDocId: input.receiptDocId ?? null,
      },
    });

    await recordAuditLog(
      {
        organizationId,
        userId,
        action: "EXPENSE_RECORDED",
        entityType: "Expense",
        entityId: expense.id,
        summary: `Recorded ${expense.category} expense ₹${amount.toFixed(2)} for ${property.name}`,
      },
      tx
    );

    return expense;
  });
}

async function getExpensesAndNoiSummary(organizationId, propertyId) {
  const propFilter =
    propertyId && propertyId !== "ALL" ? propertyId : undefined;

  const [expenses, incomePayments, properties] = await Promise.all([
    prisma.expense.findMany({
      where: {
        organizationId,
        ...(propFilter ? { propertyId: propFilter } : {}),
      },
      include: { property: { select: { id: true, name: true } } },
      orderBy: { expenseDate: "desc" },
    }),
    prisma.payment.findMany({
      where: {
        organizationId,
        status: "COMPLETED",
        ...(propFilter ? { propertyId: propFilter } : {}),
      },
      select: { amountReceived: true },
    }),
    prisma.property.findMany({
      where: { organizationId, isActive: true },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const totalIncome = decimalToNumber(
    sumMoney(incomePayments.map((p) => p.amountReceived))
  );
  const totalExpenses = decimalToNumber(sumMoney(expenses.map((e) => e.amount)));
  const netOperatingIncome = totalIncome - totalExpenses;

  return {
    expenses,
    properties,
    totals: {
      totalIncome,
      totalExpenses,
      netOperatingIncome,
    },
  };
}

module.exports = {
  createMaintenanceRequest,
  updateMaintenanceStatus,
  listMaintenanceRequests,
  createExpense,
  getExpensesAndNoiSummary,
};
