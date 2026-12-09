import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startTestDatabase, type TestDbHandle } from "@/tests/helpers/test-db";

let handle: TestDbHandle;

describe("Phase 2 Integration: Properties, Units & Cross-Org Isolation", () => {
  beforeAll(async () => {
    handle = await startTestDatabase();
  });

  afterAll(async () => {
    await handle.stop();
  });

  it("creates properties and units, enforces unique unit numbers, and blocks cross-org access", async () => {
    const { registerOwnerAccount } = await import("@/services/auth.service");
    const {
      createProperty,
      createUnit,
      getPropertyDashboard,
      listPropertiesWithMetrics,
    } = await import("@/services/property.service");

    const ownerA = await registerOwnerAccount({
      name: "Owner A",
      email: "ownera-p2@rentde.test",
      password: "Password123!",
      organizationName: "Workspace A",
    });

    const ownerB = await registerOwnerAccount({
      name: "Owner B",
      email: "ownerb-p2@rentde.test",
      password: "Password123!",
      organizationName: "Workspace B",
    });

    const propA = await createProperty(ownerA.organization.id, ownerA.user.id, {
      name: "Green Residency",
      propertyType: "RESIDENTIAL_BUILDING",
      addressLine1: "12 MG Road",
      city: "Bengaluru",
      state: "Karnataka",
      pinCode: "560001",
      numberOfFloors: 3,
      totalUnitsTarget: 6,
    });

    const unit1 = await createUnit(
      ownerA.organization.id,
      propA.id,
      ownerA.user.id,
      {
        unitNumber: "F01",
        floor: "1st",
        unitType: "2 BHK",
        defaultRent: 15000,
        defaultDeposit: 45000,
        status: "VACANT",
        allowSharedOccupancy: false,
      }
    );
    expect(unit1.unitNumber).toBe("F01");

    // Duplicate unit number in same property rejected
    await expect(
      createUnit(ownerA.organization.id, propA.id, ownerA.user.id, {
        unitNumber: "F01",
        floor: "1st",
        unitType: "2 BHK",
        defaultRent: 16000,
        defaultDeposit: 45000,
        status: "VACANT",
        allowSharedOccupancy: false,
      })
    ).rejects.toThrow();

    // Owner B cannot view Owner A's property dashboard or create units on it
    await expect(
      getPropertyDashboard(ownerB.organization.id, propA.id)
    ).rejects.toThrow();

    await expect(
      createUnit(ownerB.organization.id, propA.id, ownerB.user.id, {
        unitNumber: "F02",
        floor: "1st",
        unitType: "2 BHK",
        defaultRent: 15000,
        defaultDeposit: 45000,
        status: "VACANT",
        allowSharedOccupancy: false,
      })
    ).rejects.toThrow();

    const ownerBProps = await listPropertiesWithMetrics(ownerB.organization.id);
    expect(ownerBProps).toHaveLength(0);
  });
});
