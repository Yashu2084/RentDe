import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startTestDatabase, type TestDbHandle } from "@/tests/helpers/test-db";

let handle: TestDbHandle;

describe("Phase 9 Integration: Maintenance Requests, Expenses & NOI", () => {
  beforeAll(async () => {
    handle = await startTestDatabase();
  });

  afterAll(async () => {
    await handle.stop();
  });

  it("tracks maintenance tickets through resolution and computes property-level NOI separately from rental income", async () => {
    const { registerOwnerAccount } = await import("@/services/auth.service");
    const { createProperty, createUnit } = await import(
      "@/services/property.service"
    );
    const { registerTenant } = await import("@/services/tenant.service");
    const { recordPayment } = await import("@/services/payment.service");
    const {
      createMaintenanceRequest,
      updateMaintenanceStatus,
      createExpense,
      getExpensesAndNoiSummary,
    } = await import("@/services/operations.service");

    const owner = await registerOwnerAccount({
      name: "Owner P9",
      email: "owner-p9@rentde.test",
      password: "Password123!",
      organizationName: "P9 Estates",
    });

    const prop = await createProperty(owner.organization.id, owner.user.id, {
      name: "Silver Oak",
      propertyType: "APARTMENT",
      addressLine1: "99 HSR Layout",
      city: "Bengaluru",
      state: "Karnataka",
      pinCode: "560102",
      numberOfFloors: 2,
      totalUnitsTarget: 2,
    });

    const unit = await createUnit(
      owner.organization.id,
      prop.id,
      owner.user.id,
      {
        unitNumber: "101",
        floor: "1st",
        unitType: "2 BHK",
        defaultRent: 20000,
        defaultDeposit: 50000,
        status: "VACANT",
        allowSharedOccupancy: false,
      }
    );

    const { tenancy } = await registerTenant(
      owner.organization.id,
      owner.user.id,
      {
        fullName: "Deepak Joshi",
        mobileNumber: "9810011223",
        tenancy: {
          propertyId: prop.id,
          unitId: unit.id,
          monthlyRent: 20000,
          moveInDate: "2026-01-01",
        },
      }
    );

    await recordPayment(owner.organization.id, owner.user.id, {
      tenancyId: tenancy!.id,
      amountReceived: 20000,
      paymentDate: "2026-01-05",
      paymentMethod: "UPI",
    });

    const ticket = await createMaintenanceRequest(
      owner.organization.id,
      owner.user.id,
      {
        propertyId: prop.id,
        unitId: unit.id,
        title: "Kitchen sink leak",
        description: "Pipe joint leaking below sink",
        priority: "HIGH",
        assignedTo: "Ramesh Plumber",
        estimatedCost: 1500,
      }
    );
    expect(ticket.status).toBe("OPEN");

    const resolved = await updateMaintenanceStatus(
      owner.organization.id,
      ticket.id,
      owner.user.id,
      {
        status: "RESOLVED",
        actualCost: 1200,
      }
    );
    expect(resolved.status).toBe("RESOLVED");
    expect(resolved.resolvedAt).toBeTruthy();

    await createExpense(owner.organization.id, owner.user.id, {
      propertyId: prop.id,
      category: "REPAIR",
      amount: 1200,
      expenseDate: "2026-01-10",
      vendorName: "Ramesh Plumber",
      description: "Kitchen sink pipe replacement",
    });

    const summary = await getExpensesAndNoiSummary(owner.organization.id);
    expect(summary.totals.totalIncome).toBe(20000);
    expect(summary.totals.totalExpenses).toBe(1200);
    expect(summary.totals.netOperatingIncome).toBe(18800);
  });
});
