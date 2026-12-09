import { prisma } from "@/lib/prisma";
import { ServiceError } from "@/lib/utils/api-response";
import { recordAuditLog } from "@/services/audit.service";
import {
  addMoney,
  compareMoney,
  divMoney,
  formatINR,
  mulMoney,
  roundMoney,
  subMoney,
} from "@/lib/utils/money";
import { formatDateIN, startOfDayIST } from "@/lib/utils/date";
import {
  ProrationPolicy,
  RentRevisionMode,
  RentRevisionStatus,
  RentRevisionType,
} from "@prisma/client";

export async function createRentRevision(
  organizationId: string,
  userId: string,
  input: {
    tenancyId: string;
    revisionType: RentRevisionType;
    changeMode: RentRevisionMode;
    changeValue: number;
    effectiveDate: string | Date;
    prorationPolicy: ProrationPolicy;
    reason?: string | null;
  }
) {
  const effectiveDate = new Date(input.effectiveDate);
  if (Number.isNaN(effectiveDate.getTime())) {
    throw new ServiceError("Invalid effective date", 400);
  }

  return prisma.$transaction(async (tx) => {
    const tenancy = await tx.tenancy.findFirst({
      where: { id: input.tenancyId, organizationId },
      include: {
        tenant: { select: { id: true, fullName: true } },
        property: { select: { name: true } },
        unit: { select: { unitNumber: true } },
      },
    });
    if (!tenancy) throw new ServiceError("Tenancy not found", 404);
    if (tenancy.status === "ENDED") {
      throw new ServiceError("Cannot revise rent on an ended tenancy", 400);
    }

    const previousRent = roundMoney(tenancy.monthlyRent);
    const changeVal = roundMoney(input.changeValue);
    const delta =
      input.changeMode === RentRevisionMode.PERCENTAGE
        ? roundMoney(mulMoney(previousRent, divMoney(changeVal, 100)))
        : changeVal;

    const revisedRent =
      input.revisionType === RentRevisionType.INCREASE
        ? addMoney(previousRent, delta)
        : subMoney(previousRent, delta);

    if (compareMoney(revisedRent, 0) <= 0) {
      throw new ServiceError("Revised rent must remain greater than ₹0", 400);
    }

    const todayStart = startOfDayIST(new Date());
    const effStart = startOfDayIST(effectiveDate);
    const isImmediate = effStart <= todayStart;

    const revision = await tx.rentRevision.create({
      data: {
        organizationId,
        tenancyId: tenancy.id,
        revisionType: input.revisionType,
        changeMode: input.changeMode,
        changeValue: changeVal,
        previousRent,
        revisedRent,
        effectiveDate,
        prorationPolicy: input.prorationPolicy,
        reason: input.reason?.trim() || null,
        status: isImmediate
          ? RentRevisionStatus.APPLIED
          : RentRevisionStatus.SCHEDULED,
        appliedAt: isImmediate ? new Date() : null,
      },
    });

    if (isImmediate) {
      await tx.tenancy.update({
        where: { id: tenancy.id },
        data: { monthlyRent: revisedRent },
      });
    }

    await recordAuditLog(
      {
        organizationId,
        userId,
        action: "RENT_REVISION_CREATED",
        entityType: "RentRevision",
        entityId: revision.id,
        summary: `Rent ${input.revisionType.toLowerCase()} for ${tenancy.tenant.fullName} (${tenancy.property.name} Unit ${tenancy.unit.unitNumber}): ${formatINR(previousRent)} → ${formatINR(revisedRent)} effective ${formatDateIN(effectiveDate)}`,
      },
      tx
    );

    const previewMessage = `Hello ${tenancy.tenant.fullName}, please note that the monthly rent for ${tenancy.property.name}, Unit ${tenancy.unit.unitNumber}, is revised from ${formatINR(previousRent)} to ${formatINR(revisedRent)} effective ${formatDateIN(effectiveDate)}.${input.reason ? ` Reason: ${input.reason}.` : ""}`;

    return { revision, previewMessage };
  });
}

export async function listRentRevisions(
  organizationId: string,
  tenancyId?: string
) {
  return prisma.rentRevision.findMany({
    where: {
      organizationId,
      ...(tenancyId ? { tenancyId } : {}),
    },
    include: {
      tenancy: {
        include: {
          tenant: { select: { id: true, fullName: true } },
          property: { select: { id: true, name: true } },
          unit: { select: { id: true, unitNumber: true } },
        },
      },
    },
    orderBy: [{ effectiveDate: "desc" }, { createdAt: "desc" }],
  });
}

export async function cancelScheduledRevision(
  organizationId: string,
  revisionId: string,
  userId: string
) {
  const rev = await prisma.rentRevision.findFirst({
    where: { id: revisionId, organizationId },
  });
  if (!rev) throw new ServiceError("Rent revision not found", 404);
  if (rev.status !== RentRevisionStatus.SCHEDULED) {
    throw new ServiceError("Only scheduled revisions can be cancelled", 400);
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.rentRevision.update({
      where: { id: rev.id },
      data: { status: RentRevisionStatus.CANCELLED },
    });
    await recordAuditLog(
      {
        organizationId,
        userId,
        action: "RENT_REVISION_CANCELLED",
        entityType: "RentRevision",
        entityId: rev.id,
        summary: `Cancelled scheduled rent revision (${formatINR(rev.previousRent)} → ${formatINR(rev.revisedRent)})`,
      },
      tx
    );
    return updated;
  });
}
