const { z } = require("zod");
const { PaymentMethod } = require("@prisma/client");

const generateRentInvoicesSchema = z.object({
  year: z.coerce.number().int().min(2020).max(2100),
  month: z.coerce.number().int().min(1).max(12),
  tenancyId: z.string().uuid().optional(),
});

const invoiceAdjustmentSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("ADJUST"),
    additionalCharges: z.coerce.number().min(0).optional(),
    discountAmount: z.coerce.number().min(0).optional(),
    notes: z.string().trim().max(500).optional(),
  }),
  z.object({
    action: z.literal("WAIVE"),
    reason: z.string().trim().min(2, "Reason is required").max(500),
  }),
  z.object({
    action: z.literal("CANCEL"),
    reason: z.string().trim().min(2, "Reason is required").max(500),
  }),
]);

const recordPaymentSchema = z.object({
  tenancyId: z.string().uuid("Select a valid tenancy"),
  amountReceived: z.coerce
    .number()
    .positive("Amount received must be greater than 0")
    .max(100000000),
  paymentDate: z.string().min(1, "Payment date is required"),
  paymentMethod: z.nativeEnum(PaymentMethod),
  transactionReference: z.string().trim().max(120).optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
  allocations: z
    .array(
      z.object({
        invoiceId: z.string().uuid(),
        amount: z.coerce.number().positive(),
      })
    )
    .optional(),
});

const reversePaymentSchema = z.object({
  reason: z.string().trim().min(3, "Reversal reason is required").max(500),
});

module.exports = {
  generateRentInvoicesSchema,
  invoiceAdjustmentSchema,
  recordPaymentSchema,
  reversePaymentSchema,
};
