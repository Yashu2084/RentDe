import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startTestDatabase, type TestDbHandle } from "@/tests/helpers/test-db";

let handle: TestDbHandle;

describe("Phase 4 Integration: Rent Engine, Partial/Advance Payments, Reversals & PDF Receipt", () => {
  beforeAll(async () => {
    handle = await startTestDatabase();
  });

  afterAll(async () => {
    await handle.stop();
  });

  it("generates idempotent invoices, handles partial/advance payments, reversals, and generates PDF receipt", async () => {
    const { registerOwnerAccount } = await import("@/services/auth.service");
    const { createProperty, createUnit } = await import(
      "@/services/property.service"
    );
    const { registerTenant } = await import("@/services/tenant.service");
    const { generateMonthlyInvoices } = await import("@/services/rent.service");
    const {
      recordPayment,
      reversePayment,
      generatePaymentReceiptPdf,
    } = await import("@/services/payment.service");

    const owner = await registerOwnerAccount({
      name: "Owner P4",
      email: "owner-p4@rentde.test",
      password: "Password123!",
      organizationName: "P4 Estates",
    });

    const prop = await createProperty(owner.organization.id, owner.user.id, {
      name: "Green Residency",
      propertyType: "RESIDENTIAL_BUILDING",
      addressLine1: "10 Indiranagar",
      city: "Bengaluru",
      state: "Karnataka",
      pinCode: "560038",
      numberOfFloors: 2,
      totalUnitsTarget: 4,
    });

    const unit = await createUnit(
      owner.organization.id,
      prop.id,
      owner.user.id,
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

    const { tenancy } = await registerTenant(
      owner.organization.id,
      owner.user.id,
      {
        fullName: "Kiran Nair",
        mobileNumber: "9880011223",
        tenancy: {
          propertyId: prop.id,
          unitId: unit.id,
          monthlyRent: 15000,
          securityDepositAmount: 45000,
          moveInDate: "2026-01-01",
          rentDueDay: 5,
        },
      }
    );

    // 1. Generate January 2026 invoice
    const gen1 = await generateMonthlyInvoices({
      organizationId: owner.organization.id,
      userId: owner.user.id,
      year: 2026,
      month: 1,
    });
    expect(gen1.createdCount).toBe(1);
    const janInvoice = gen1.invoices[0];
    expect(janInvoice.totalAmount.toFixed(2)).toBe("15000.00");

    // 2. Duplicate invoice prevention
    const genDup = await generateMonthlyInvoices({
      organizationId: owner.organization.id,
      userId: owner.user.id,
      year: 2026,
      month: 1,
    });
    expect(genDup.createdCount).toBe(0);
    expect(genDup.skippedCount).toBe(1);

    // 3. Partial payment ₹10,000 -> Outstanding ₹5,000
    const pay1 = await recordPayment(owner.organization.id, owner.user.id, {
      tenancyId: tenancy!.id,
      amountReceived: 10000,
      paymentDate: "2026-01-04",
      paymentMethod: "UPI",
      transactionReference: "UPI-10001",
    });
    const invAfterPay1 = await handle.prisma.rentInvoice.findUniqueOrThrow({
      where: { id: janInvoice.id },
    });
    expect(invAfterPay1.paidAmount.toFixed(2)).toBe("10000.00");
    expect(invAfterPay1.outstandingAmount.toFixed(2)).toBe("5000.00");
    expect(invAfterPay1.status).toBe("PARTIALLY_PAID");

    // 4. Second payment ₹7,000 -> ₹5,000 settles Jan invoice + ₹2,000 stored as advance credit!
    const pay2 = await recordPayment(owner.organization.id, owner.user.id, {
      tenancyId: tenancy!.id,
      amountReceived: 7000,
      paymentDate: "2026-01-05",
      paymentMethod: "NEFT",
    });
    expect(pay2.allocatedAmount.toFixed(2)).toBe("5000.00");
    expect(pay2.advanceAmount.toFixed(2)).toBe("2000.00");

    const invAfterPay2 = await handle.prisma.rentInvoice.findUniqueOrThrow({
      where: { id: janInvoice.id },
    });
    expect(invAfterPay2.outstandingAmount.toFixed(2)).toBe("0.00");
    expect(invAfterPay2.status).toBe("PAID");

    // 5. Generate PDF Receipt for pay1
    const pdf = await generatePaymentReceiptPdf(owner.organization.id, pay1.id);
    expect(pdf.buffer.subarray(0, 4).toString()).toBe("%PDF");
    expect(pdf.filename).toContain(".pdf");

    // 6. Generate February 2026 invoice -> ₹2,000 advance credit auto-applied!
    const genFeb = await generateMonthlyInvoices({
      organizationId: owner.organization.id,
      userId: owner.user.id,
      year: 2026,
      month: 2,
    });
    expect(genFeb.createdCount).toBe(1);
    const febInv = genFeb.invoices[0];
    expect(febInv.paidAmount.toFixed(2)).toBe("2000.00");
    expect(febInv.outstandingAmount.toFixed(2)).toBe("13000.00");
    expect(febInv.status).toBe("PARTIALLY_PAID");

    // 7. Reverse pay1 -> Jan invoice reverts to PARTIALLY_PAID (₹5,000 paid from pay2, ₹10,000 outstanding)
    const reversed = await reversePayment(
      owner.organization.id,
      pay1.id,
      owner.user.id,
      "Test reversal"
    );
    expect(reversed.status).toBe("REVERSED");
    const invAfterRev = await handle.prisma.rentInvoice.findUniqueOrThrow({
      where: { id: janInvoice.id },
    });
    expect(invAfterRev.paidAmount.toFixed(2)).toBe("5000.00");
    expect(invAfterRev.outstandingAmount.toFixed(2)).toBe("10000.00");
    expect(invAfterRev.status).toBe("PARTIALLY_PAID");
  });
});
