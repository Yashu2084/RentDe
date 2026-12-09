import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startTestDatabase, type TestDbHandle } from "@/tests/helpers/test-db";

let handle: TestDbHandle;

describe("Phase 3 Integration: Tenant Registration, Tenancy Lifecycle & Deposit Settlement", () => {
  beforeAll(async () => {
    handle = await startTestDatabase();
  });

  afterAll(async () => {
    await handle.stop();
  });

  it("handles full tenancy lifecycle, prevents occupied unit double-assignment, and settles deposit on move-out", async () => {
    const { registerOwnerAccount } = await import("@/services/auth.service");
    const { createProperty, createUnit } = await import(
      "@/services/property.service"
    );
    const {
      registerTenant,
      getTenantProfile,
      transitionTenancyLifecycle,
    } = await import("@/services/tenant.service");

    const owner = await registerOwnerAccount({
      name: "Owner P3",
      email: "owner-p3@rentde.test",
      password: "Password123!",
      organizationName: "P3 Estates",
    });

    const otherOwner = await registerOwnerAccount({
      name: "Other Owner",
      email: "other-p3@rentde.test",
      password: "Password123!",
      organizationName: "Other Estates",
    });

    const prop = await createProperty(owner.organization.id, owner.user.id, {
      name: "Sunrise Apartments",
      propertyType: "APARTMENT",
      addressLine1: "100 Residency Road",
      city: "Pune",
      state: "Maharashtra",
      pinCode: "411001",
      numberOfFloors: 4,
      totalUnitsTarget: 8,
    });

    const unit = await createUnit(
      owner.organization.id,
      prop.id,
      owner.user.id,
      {
        unitNumber: "A101",
        floor: "1st",
        unitType: "2 BHK",
        defaultRent: 18000,
        defaultDeposit: 50000,
        status: "VACANT",
        allowSharedOccupancy: false,
      }
    );

    const { tenant, tenancy } = await registerTenant(
      owner.organization.id,
      owner.user.id,
      {
        fullName: "Rahul Verma",
        mobileNumber: "9876543210",
        email: "rahul@example.in",
        tenancy: {
          propertyId: prop.id,
          unitId: unit.id,
          monthlyRent: 18000,
          securityDepositAmount: 50000,
          depositCollected: true,
          moveInDate: "2026-01-01",
          agreementStartDate: "2026-01-01",
          agreementEndDate: "2026-11-30",
        },
      }
    );

    expect(tenancy).toBeTruthy();
    expect(tenancy!.status).toBe("ACTIVE");

    const occupiedUnit = await handle.prisma.unit.findUnique({
      where: { id: unit.id },
    });
    expect(occupiedUnit?.status).toBe("OCCUPIED");

    // Prevent accidental reassignment of occupied unit
    await expect(
      registerTenant(owner.organization.id, owner.user.id, {
        fullName: "Duplicate Tenant",
        mobileNumber: "9876500000",
        tenancy: {
          propertyId: prop.id,
          unitId: unit.id,
          monthlyRent: 19000,
          moveInDate: "2026-02-01",
        },
      })
    ).rejects.toThrow();

    // Cross-org access denied
    await expect(
      getTenantProfile(otherOwner.organization.id, tenant.id)
    ).rejects.toThrow();

    // Record notice -> Vacating -> Complete Move-out & Deposit Settlement
    await transitionTenancyLifecycle(
      owner.organization.id,
      tenancy!.id,
      owner.user.id,
      {
        action: "RECORD_NOTICE",
        noticeGivenDate: "2026-10-01",
        expectedMoveOutDate: "2026-10-31",
      }
    );

    await transitionTenancyLifecycle(
      owner.organization.id,
      tenancy!.id,
      owner.user.id,
      {
        action: "COMPLETE_MOVE_OUT",
        actualMoveOutDate: "2026-10-31",
        finalRentAdjustment: 0,
        utilityAdjustment: 0,
        depositDeductedAmount: 5000,
        depositRefundedAmount: 45000,
        deductionReason: "Painting & deep clean",
        settlementNotes: "Keys returned",
      }
    );

    const vacatedUnit = await handle.prisma.unit.findUnique({
      where: { id: unit.id },
    });
    expect(vacatedUnit?.status).toBe("VACANT");

    const profileAfter = await getTenantProfile(owner.organization.id, tenant.id);
    expect(profileAfter.tenant.status).toBe("VACATED");
    expect(profileAfter.tenant.tenancies).toHaveLength(1);
    expect(profileAfter.tenant.tenancies[0].securityDeposit?.status).toBe(
      "PARTIALLY_REFUNDED"
    );
  });
});
