import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startTestDatabase, type TestDbHandle } from "@/tests/helpers/test-db";

let handle: TestDbHandle;

describe("Phase 10 E2E: Complete 24-Step Definition of Done Workflow", () => {
  beforeAll(async () => {
    handle = await startTestDatabase();
  });

  afterAll(async () => {
    await handle.stop();
  });

  it("executes all 24 RENTDE lifecycle, financial, reporting, and isolation steps end-to-end", async () => {
    const { registerOwnerAccount, authenticateOwner } = await import(
      "@/services/auth.service"
    );
    const { createProperty, createUnit, getPropertyDashboard } = await import(
      "@/services/property.service"
    );
    const {
      registerTenant,
      getTenantProfile,
      transitionTenancyLifecycle,
    } = await import("@/services/tenant.service");
    const { generateMonthlyInvoices, getInvoiceDetail } = await import(
      "@/services/rent.service"
    );
    const {
      recordPayment,
      getPaymentDetail,
      generatePaymentReceiptPdf,
    } = await import("@/services/payment.service");
    const { createRentRevision } = await import(
      "@/services/rent-revision.service"
    );
    const { createAndDispatchNotification } = await import(
      "@/services/notification.service"
    );
    const { generateReport } = await import("@/services/report.service");

    // 1-3. Owner registers, logs in, workspace created
    const owner1 = await registerOwnerAccount({
      name: "Arvind Patel",
      email: "arvind@patelholdings.in",
      password: "StrongPassword@2026",
      organizationName: "Patel Holdings",
    });
    const authed = await authenticateOwner(
      "arvind@patelholdings.in",
      "StrongPassword@2026"
    );
    expect(authed.id).toBe(owner1.user.id);
    expect(owner1.organization.name).toBe("Patel Holdings");

    // 4-5. Owner adds property and units
    const prop = await createProperty(owner1.organization.id, owner1.user.id, {
      name: "Green Residency",
      propertyType: "RESIDENTIAL_BUILDING",
      addressLine1: "14, 12th Main, Indiranagar",
      city: "Bengaluru",
      state: "Karnataka",
      pinCode: "560038",
      numberOfFloors: 2,
      totalUnitsTarget: 2,
    });
    const unitF01 = await createUnit(
      owner1.organization.id,
      prop.id,
      owner1.user.id,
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

    // 6-8. Owner registers tenant, assigns to unit, sets monthly rent
    const { tenant, tenancy } = await registerTenant(
      owner1.organization.id,
      owner1.user.id,
      {
        fullName: "Rahul Sharma",
        mobileNumber: "9876543210",
        email: "rahul@tenant.in",
        tenancy: {
          propertyId: prop.id,
          unitId: unitF01.id,
          monthlyRent: 15000,
          securityDepositAmount: 45000,
          depositCollected: true,
          moveInDate: "2026-01-01",
          rentDueDay: 5,
        },
      }
    );

    // 9. System generates rent invoice
    const gen = await generateMonthlyInvoices({
      organizationId: owner1.organization.id,
      userId: owner1.user.id,
      year: 2026,
      month: 1,
    });
    expect(gen.createdCount).toBe(1);
    const inv = gen.invoices[0];
    expect(inv.totalAmount.toFixed(2)).toBe("15000.00");

    // 10-11. Partial payment ₹10,000 -> outstanding ₹5,000
    await recordPayment(owner1.organization.id, owner1.user.id, {
      tenancyId: tenancy!.id,
      amountReceived: 10000,
      paymentDate: "2026-01-04",
      paymentMethod: "UPI",
      transactionReference: "UPI-001",
    });
    const midInv = await getInvoiceDetail(owner1.organization.id, inv.id);
    expect(midInv.outstandingAmount.toFixed(2)).toBe("5000.00");
    expect(midInv.status).toBe("PARTIALLY_PAID");

    // 12-14. Remaining payment ₹5,000 -> Invoice Paid -> PDF receipt
    const finalPay = await recordPayment(
      owner1.organization.id,
      owner1.user.id,
      {
        tenancyId: tenancy!.id,
        amountReceived: 5000,
        paymentDate: "2026-01-05",
        paymentMethod: "NEFT",
        transactionReference: "NEFT-002",
      }
    );
    const paidInv = await getInvoiceDetail(owner1.organization.id, inv.id);
    expect(paidInv.outstandingAmount.toFixed(2)).toBe("0.00");
    expect(paidInv.status).toBe("PAID");
    const pdf = await generatePaymentReceiptPdf(
      owner1.organization.id,
      finalPay.id
    );
    expect(pdf.buffer.subarray(0, 4).toString()).toBe("%PDF");

    // 15-17. Owner increases rent (scheduled future revision) & notifies tenant
    const { revision, previewMessage } = await createRentRevision(
      owner1.organization.id,
      owner1.user.id,
      {
        tenancyId: tenancy!.id,
        revisionType: "INCREASE",
        changeMode: "FIXED",
        changeValue: 1500,
        effectiveDate: "2027-02-01",
        prorationPolicy: "NEXT_FULL_CYCLE",
        reason: "Annual escalation",
      }
    );
    expect(revision.revisedRent.toFixed(2)).toBe("16500.00");
    const notif = await createAndDispatchNotification({
      organizationId: owner1.organization.id,
      userId: owner1.user.id,
      tenantId: tenant.id,
      tenancyId: tenancy!.id,
      type: "RENT_INCREASE",
      channel: "IN_APP",
      recipientName: tenant.fullName,
      message: previewMessage,
    });
    expect(notif.status).toBe("DELIVERED");

    // 18-22. Record notice -> Vacate -> Settle security deposit -> Unit vacant -> Historical records accessible
    await transitionTenancyLifecycle(
      owner1.organization.id,
      tenancy!.id,
      owner1.user.id,
      {
        action: "RECORD_NOTICE",
        noticeGivenDate: "2026-05-01",
        expectedMoveOutDate: "2026-05-31",
      }
    );
    await transitionTenancyLifecycle(
      owner1.organization.id,
      tenancy!.id,
      owner1.user.id,
      {
        action: "COMPLETE_MOVE_OUT",
        actualMoveOutDate: "2026-05-31",
        finalRentAdjustment: 0,
        utilityAdjustment: 0,
        depositDeductedAmount: 2000,
        depositRefundedAmount: 43000,
        deductionReason: "Deep cleaning",
        settlementNotes: "Settled cleanly",
      }
    );

    const updatedUnit = await handle.prisma.unit.findUniqueOrThrow({
      where: { id: unitF01.id },
    });
    expect(updatedUnit.status).toBe("VACANT");

    const historicalProfile = await getTenantProfile(
      owner1.organization.id,
      tenant.id
    );
    expect(historicalProfile.tenant.payments).toHaveLength(2);
    expect(historicalProfile.tenant.rentInvoices).toHaveLength(1);
    expect(historicalProfile.tenant.tenancies[0].status).toBe("ENDED");

    // 23. Owner views accurate financial reports
    const incomeReport = await generateReport(owner1.organization.id, {
      type: "property_wise_income",
    });
    expect(incomeReport.rows[0][2]).toBe("₹15,000");

    // 24. Different owner cannot access any of Owner 1's records
    const owner2 = await registerOwnerAccount({
      name: "Other Landlord",
      email: "owner2@other.in",
      password: "OtherPassword@2026",
      organizationName: "Other Holdings",
    });
    await expect(
      getPropertyDashboard(owner2.organization.id, prop.id)
    ).rejects.toThrow();
    await expect(
      getTenantProfile(owner2.organization.id, tenant.id)
    ).rejects.toThrow();
    await expect(
      getInvoiceDetail(owner2.organization.id, inv.id)
    ).rejects.toThrow();
    await expect(
      getPaymentDetail(owner2.organization.id, finalPay.id)
    ).rejects.toThrow();
  });
});
