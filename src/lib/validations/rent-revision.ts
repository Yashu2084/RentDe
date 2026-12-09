import { z } from "zod";
import {
  ProrationPolicy,
  RentRevisionMode,
  RentRevisionType,
} from "@prisma/client";

export const createRentRevisionSchema = z.object({
  tenancyId: z.string().uuid("Select a valid tenancy"),
  revisionType: z.nativeEnum(RentRevisionType),
  changeMode: z.nativeEnum(RentRevisionMode),
  changeValue: z.coerce
    .number()
    .positive("Revision amount or percentage must be positive"),
  effectiveDate: z.string().min(1, "Effective date is required"),
  prorationPolicy: z
    .nativeEnum(ProrationPolicy)
    .default(ProrationPolicy.NEXT_FULL_CYCLE),
  reason: z.string().trim().max(500).optional().nullable(),
});
