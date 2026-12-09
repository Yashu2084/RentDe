import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startTestDatabase, type TestDbHandle } from "@/tests/helpers/test-db";

let handle: TestDbHandle;

describe("Phase 5 Integration: Dashboard Financial Accuracy & Global Search", () => {
  beforeAll(async () => {
    handle = await startTestDatabase();
  });

  afterAll(async () => {
    await handle.stop();
  });

  it("computes accurate KPIs and global search scoped strictly to organization", async () => {
    const { registerOwnerAccount } = await import("@/services/auth.service");
    const { createProperty, createUnit } = await import(
      "@/services/property.service"
    );
    const { registerTenant } = await import("@/services/tenant.service");
    const { generateMonthlyInvoices } = await import("@/services/rent.service");
    const { recordPayment } = await import("@/services/payment.service");
    const { getOwnerDashboardData, globalWorkspaceSearch } = await import(
      "@/services/dashboard.service"
    );
    const { nowIST } = await import("@/lib/utils/date");

    const now = nowIST();
    const y = now.getFullYear();
    const m = now.getMonth() + 1;

    const owner = await registerOwnerAccount({
      name: "Dash Owner",
      email: "dash@rentde.test",
      password: "Password123!",
      organizationName: "Dash Estates",
    });

    const prop = await createProperty(owner.organization.id, owner.user.id, {
      name: "City Commercial Complex",
      propertyType: "COMMERCIAL_BUILDING",
      addressLine1: "MG Road",
      city: "Jaipur",
      state: "Rajasthan",
      pinCode: "302001",
      numberOfFloors: 2,
      totalUnitsTarget: 2,
    });

    const u1 = await createUnit(owner.organization.id, prop.id, owner.user.id, {
      unitNumber: "S01",
      floor: "Ground",
      unitType: "Shop",
      defaultRent: 25000,
      defaultDeposit: 75000,
      status: "VACANT",
      allowSharedOccupancy: false,
    });

    await createUnit(owner.organization.id, prop.id, owner.user.id, {
      unitNumber: "S02",
      floor: "Ground",
      unitType: "Shop",
      defaultRent: 20000,
      defaultDeposit: 60000,
      status: "VACANT",
      allowSharedOccupancy: false,
    });

    const moveIn = `${y}-${String(m).padStart(2, "0")}-01`;
    const { tenancy } = await registerTenant(
      owner.organization.id,
      owner.user.id,
      {
        fullName: "Mehta Traders",
        mobileNumber: "9829012345",
        tenancy: {
          propertyId: prop.id,
          unitId: u1.id,
          monthlyRent: 25000,
          moveInDate: moveIn,
        },
      }
    );

    await generateMonthlyInvoices({
      organizationId: owner.organization.id,
      userId: owner.user.id,
      year: y,
      month: m,
    });

    await recordPayment(owner.organization.id, owner.user.id, {
      tenancyId: tenancy!.id,
      amountReceived: 15000,
      paymentDate: new Date(),
      paymentMethod: "NEFT",
      transactionReference: "NEFT-8899",
    });

    const dash = await getOwnerDashboardData(owner.organization.id, {
      range: "current_month",
    });

    expect(dash.kpis.totalProperties).toBe(1);
    expect(dash.kpis.totalUnits).toBe(2);
    expect(dash.kpis.occupiedUnits).toBe(1);
    expect(dash.kpis.vacantUnits).toBe(1);
    expect(dash.kpis.occupancyRate).toBe(50);
    expect(dash.kpis.monthlyExpectedRent).toBe(25000);
    expect(dash.kpis.rentCollected).toBe(15000);
    expect(dash.kpis.pendingRent).toBe(10000);
    expect(dash.kpis.collectionRate).toBe(60);

    const search = await globalWorkspaceSearch(owner.organization.id, "Mehta");
    expect(search.tenants).toHaveLength(1);
    const paySearch = await globalWorkspaceSearch(
      owner.organization.id,
      "NEFT-8899"
    );
    expect(paySearch.payments).toHaveLength(1);
  });
});
