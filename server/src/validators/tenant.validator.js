const { z } = require("zod");
const { BillingFrequency, TenantStatus } = require("@prisma/client");

const createTenancyInputSchema = z.object({
  propertyId: z.string().uuid("Select a valid property"),
  unitId: z.string().uuid("Select a valid unit"),
  monthlyRent: z.coerce.number().positive("Monthly rent must be greater than 0"),
  additionalCharges: z.coerce.number().min(0).default(0),
  securityDepositAmount: z.coerce.number().min(0).default(0),
  depositCollected: z.boolean().default(true),
  rentDueDay: z.coerce.number().int().min(1).max(31).default(5),
  billingFrequency: z
    .nativeEnum(BillingFrequency)
    .default(BillingFrequency.MONTHLY),
  customFrequencyMonths: z.coerce.number().int().min(1).max(12).optional().nullable(),
  occupantsCount: z.coerce.number().int().min(1).max(50).default(1),
  moveInDate: z.string().min(1, "Move-in date is required"),
  agreementStartDate: z.string().optional().nullable(),
  agreementEndDate: z.string().optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
});

const createTenancyRouteSchema = createTenancyInputSchema.extend({
  tenantId: z.string().uuid("Select a valid tenant"),
});

const createTenantSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(120),
  mobileNumber: z
    .string()
    .trim()
    .min(10, "Enter a valid mobile number")
    .max(20),
  email: z
    .string()
    .trim()
    .email("Enter a valid email")
    .optional()
    .or(z.literal(""))
    .nullable(),
  permanentAddress: z.string().trim().max(500).optional().nullable(),
  emergencyName: z.string().trim().max(120).optional().nullable(),
  emergencyPhone: z.string().trim().max(20).optional().nullable(),
  idType: z.string().trim().max(60).optional().nullable(),
  idReference: z.string().trim().max(100).optional().nullable(),
  whatsappOptIn: z.boolean().default(true),
  smsOptIn: z.boolean().default(true),
  emailOptIn: z.boolean().default(true),
  notes: z.string().trim().max(1000).optional().nullable(),
  tenancy: createTenancyInputSchema.optional(),
});

const updateTenantSchema = createTenantSchema
  .omit({ tenancy: true })
  .extend({
    status: z.nativeEnum(TenantStatus).optional(),
  })
  .partial();

const tenancyLifecycleActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("ACTIVATE_MOVE_IN"),
    moveInDate: z.string().optional(),
  }),
  z.object({
    action: z.literal("RECORD_NOTICE"),
    noticeGivenDate: z.string().min(1, "Notice date is required"),
    expectedMoveOutDate: z.string().min(1, "Expected move-out date is required"),
    notes: z.string().trim().max(500).optional(),
  }),
  z.object({
    action: z.literal("MARK_VACATING"),
    expectedMoveOutDate: z.string().optional(),
  }),
  z.object({
    action: z.literal("COMPLETE_MOVE_OUT"),
    actualMoveOutDate: z.string().min(1, "Actual move-out date is required"),
    finalRentAdjustment: z.coerce.number().min(0).default(0),
    utilityAdjustment: z.coerce.number().min(0).default(0),
    depositDeductedAmount: z.coerce.number().min(0).default(0),
    depositRefundedAmount: z.coerce.number().min(0).default(0),
    deductionReason: z.string().trim().max(500).optional(),
    settlementNotes: z.string().trim().max(1000).optional(),
  }),
]);

module.exports = {
  createTenancyInputSchema,
  createTenancyRouteSchema,
  createTenantSchema,
  updateTenantSchema,
  tenancyLifecycleActionSchema,
};
