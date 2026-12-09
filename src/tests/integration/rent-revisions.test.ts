import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startTestDatabase, type TestDbHandle } from "@/tests/helpers/test-db";

let handle: TestDbHandle;

describe("Phase 6 Integration: Rent Increase, Decrease & Future Revisions", () => {
  beforeAll(async () => {
    handle = await startTestDatabase();
  });

  afterAll(async () => {
    await handle.stop();
  });

  it("preserves historical invoices and applies future-dated rent revision on eligible future billing month", async () => {
    const { registerOwnerAccount } = await import("@/services/auth.service");
    const { createProperty, createUnit } = await import(
      "@/services/property.service"
    );
    const { registerTenant } = await import("@/services/tenant.service");
    const { generateMonthlyInvoices } = await import("@/services/rent.service");
    const { createRentRevision } = await import(
      "@/services/rent-revision.service"
    );

    const owner = await registerOwnerAccount({
      name: "Owner P6",
      email: "owner-p6@rentde.test",
      password: "Password123!",
      organizationName: "P6 Estates",
    });

    const prop = await createProperty(owner.organization.id, owner.user.id, {
      name: "Oakwood",
      propertyType: "APARTMENT",
      addressLine1: "14 Park Street",
      city: "Kolkata",
      state: "West Bengal",
      pinCode: "700016",
      numberOfFloors: 3,
      totalUnitsTarget: 3,
    });

    const unit = await createUnit(
      owner.organization.id,
      prop.id,
      owner.user.id,
      {
        unitNumber: "301",
        floor: "3rd",
        unitType: "2 BHK",
        defaultRent: 15000,
        defaultDeposit: 30000,
        status: "VACANT",
        allowSharedOccupancy: false,
      }
    );

    const { tenancy } = await registerTenant(
      owner.organization.id,
      owner.user.id,
      {
        fullName: "Subham Roy",
        mobileNumber: "9830011223",
        tenancy: {
          propertyId: prop.id,
          unitId: unit.id,
          monthlyRent: 15000,
          moveInDate: "2027-01-01",
        },
      }
    );

    // Jan 2027 invoice at 15,000
    const jan = await generateMonthlyInvoices({
      organizationId: owner.organization.id,
      userId: owner.user.id,
      year: 2027,
      month: 1,
    });
    expect(jan.invoices[0].totalAmount.toFixed(2)).toBe("15000.00");

    // Schedule 10% rent increase effective Feb 1, 2027 -> 16,500
    const { revision, previewMessage } = await createRentRevision(
      owner.organization.id,
      owner.user.id,
      {
        tenancyId: tenancy!.id,
        revisionType: "INCREASE",
        changeMode: "PERCENTAGE",
        changeValue: 10,
        effectiveDate: "2027-02-01",
        prorationPolicy: "NEXT_FULL_CYCLE",
        reason: "Annual 10% escalation",
      }
    );

    expect(revision.status).toBe("SCHEDULED");
    expect(revision.previousRent.toFixed(2)).toBe("15000.00");
    expect(revision.revisedRent.toFixed(2)).toBe("16500.00");
    expect(previewMessage).toContain("₹16,500");

    // Historical Jan 2027 invoice MUST remain unchanged
    const janReloaded = await handle.prisma.rentInvoice.findUniqueOrThrow({
      where: { id: jan.invoices[0].id },
    });
    expect(janReloaded.totalAmount.toFixed(2)).toBe("15000.00");

    // Generate Feb 2027 invoice -> picks up 16,500 and marks revision APPLIED
    const feb = await generateMonthlyInvoices({
      organizationId: owner.organization.id,
      userId: owner.user.id,
      year: 2027,
      month: 2,
    });
    expect(feb.invoices[0].totalAmount.toFixed(2)).toBe("16500.00");

    const revReloaded = await handle.prisma.rentRevision.findUniqueOrThrow({
      where: { id: revision.id },
    });
    expect(revReloaded.status).toBe("APPLIED");

    // Schedule a rent decrease of ₹1,500 effective Mar 1, 2027 -> 15,000
    const dec = await createRentRevision(owner.organization.id, owner.user.id, {
      tenancyId: tenancy!.id,
      revisionType: "DECREASE",
      changeMode: "FIXED",
      changeValue: 1500,
      effectiveDate: "2027-03-01",
      prorationPolicy: "NEXT_FULL_CYCLE",
      reason: "Parking removed",
    });
    expect(dec.revision.revisedRent.toFixed(2)).toBe("15000.00");
  });
});
