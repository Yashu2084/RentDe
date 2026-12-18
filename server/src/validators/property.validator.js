const { z } = require("zod");
const { PropertyType, UnitStatus } = require("@prisma/client");

const createPropertySchema = z.object({
  name: z.string().trim().min(2, "Property name is required").max(150),
  propertyType: z.nativeEnum(PropertyType),
  addressLine1: z.string().trim().min(3, "Address is required").max(200),
  addressLine2: z.string().trim().max(200).optional().nullable(),
  city: z.string().trim().min(2, "City is required").max(80),
  state: z.string().trim().min(2, "State is required").max(80),
  pinCode: z
    .string()
    .trim()
    .regex(/^[1-9][0-9]{5}$/, "Enter a valid 6-digit Indian PIN code"),
  description: z.string().trim().max(1000).optional().nullable(),
  numberOfFloors: z.coerce.number().int().min(1).max(200).default(1),
  totalUnitsTarget: z.coerce.number().int().min(1).max(2000).default(1),
  ownershipDetails: z.string().trim().max(500).optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
});

const updatePropertySchema = createPropertySchema.partial();

const createUnitSchema = z.object({
  unitNumber: z.string().trim().min(1, "Unit number is required").max(40),
  floor: z.string().trim().min(1).max(40).default("Ground"),
  unitType: z.string().trim().min(1).max(60).default("1 BHK"),
  defaultRent: z.coerce
    .number()
    .positive("Monthly rent must be greater than 0")
    .max(10000000),
  defaultDeposit: z.coerce.number().min(0).max(50000000).default(0),
  status: z.nativeEnum(UnitStatus).default(UnitStatus.VACANT),
  allowSharedOccupancy: z.boolean().default(false),
  description: z.string().trim().max(500).optional().nullable(),
});

const updateUnitSchema = createUnitSchema.partial();

module.exports = {
  createPropertySchema,
  updatePropertySchema,
  createUnitSchema,
  updateUnitSchema,
};
