const { z } = require("zod");
const {
  ExpenseCategory,
  MaintenancePriority,
  MaintenanceStatus,
  NotificationChannel,
  NotificationType,
} = require("@prisma/client");

const createMaintenanceSchema = z.object({
  propertyId: z.string().uuid("Select a valid property"),
  unitId: z.string().uuid().optional().nullable(),
  title: z.string().trim().min(2, "Issue title is required").max(160),
  description: z.string().trim().min(3, "Description is required").max(2000),
  priority: z
    .nativeEnum(MaintenancePriority)
    .default(MaintenancePriority.MEDIUM),
  assignedTo: z.string().trim().max(120).optional().nullable(),
  estimatedCost: z.coerce.number().min(0).optional().nullable(),
});

const updateMaintenanceSchema = z.object({
  id: z.string().uuid(),
  status: z.nativeEnum(MaintenanceStatus),
  assignedTo: z.string().trim().max(120).optional().nullable(),
  actualCost: z.coerce.number().min(0).optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
});

const createExpenseSchema = z.object({
  propertyId: z.string().uuid("Select a valid property"),
  category: z.nativeEnum(ExpenseCategory),
  amount: z.coerce.number().positive("Amount must be greater than 0"),
  expenseDate: z.string().min(1, "Expense date is required"),
  vendorName: z.string().trim().max(120).optional().nullable(),
  description: z.string().trim().min(2, "Description is required").max(1000),
});

const sendNotificationSchema = z.object({
  tenantId: z.string().uuid().optional().nullable(),
  tenancyId: z.string().uuid().optional().nullable(),
  type: z.nativeEnum(NotificationType),
  channel: z.nativeEnum(NotificationChannel),
  recipientName: z.string().trim().min(1),
  recipientAddress: z.string().trim().optional().nullable(),
  subject: z.string().trim().optional().nullable(),
  message: z.string().trim().min(2, "Message cannot be empty").max(2000),
  scheduledFor: z.string().optional().nullable(),
});

const updateTemplateSchema = z.object({
  id: z.string().uuid(),
  subject: z.string().trim().max(200).optional().nullable(),
  body: z.string().trim().min(5).max(2000),
  isActive: z.boolean().optional(),
});

const updateOrgSchema = z.object({
  name: z.string().trim().min(2).max(120),
  businessEmail: z
    .string()
    .trim()
    .email()
    .optional()
    .or(z.literal(""))
    .nullable(),
  businessPhone: z.string().trim().max(20).optional().nullable(),
  businessAddress: z.string().trim().max(400).optional().nullable(),
  gstNumber: z.string().trim().max(30).optional().nullable(),
  panNumber: z.string().trim().max(20).optional().nullable(),
  autoReminders: z.boolean().optional(),
  reminderDaysBefore: z.coerce.number().int().min(0).max(30).optional(),
});

module.exports = {
  createMaintenanceSchema,
  updateMaintenanceSchema,
  createExpenseSchema,
  sendNotificationSchema,
  updateTemplateSchema,
  updateOrgSchema,
};
