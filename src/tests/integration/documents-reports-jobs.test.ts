import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startTestDatabase, type TestDbHandle } from "@/tests/helpers/test-db";
import fs from "node:fs";
import path from "node:path";

let handle: TestDbHandle;

describe("Phase 8 Integration: Documents, Reports (PDF/Excel/CSV) & Daily Jobs", () => {
  beforeAll(async () => {
    process.env.LOCAL_STORAGE_PATH = "./.test-storage";
    handle = await startTestDatabase();
  });

  afterAll(async () => {
    await handle.stop();
    fs.rmSync(path.resolve(process.cwd(), ".test-storage"), {
      recursive: true,
      force: true,
    });
  });

  it("uploads private docs with signed links, exports PDF/Excel/CSV reports, and runs idempotent daily jobs with agreement expiry alerts", async () => {
    const { registerOwnerAccount } = await import("@/services/auth.service");
    const { createProperty, createUnit } = await import(
      "@/services/property.service"
    );
    const { registerTenant } = await import("@/services/tenant.service");
    const {
      uploadOrganizationDocument,
      listDocumentsWithSignedUrls,
      getDocumentBuffer,
    } = await import("@/services/document.service");
    const {
      generateReport,
      exportReportCsv,
      exportReportExcel,
      exportReportPdf,
    } = await import("@/services/report.service");
    const { runDailyAutomationJobs } = await import("@/jobs/daily.service");
    const { addDaysIST } = await import("@/lib/utils/date");

    const owner = await registerOwnerAccount({
      name: "Owner P8",
      email: "owner-p8@rentde.test",
      password: "Password123!",
      organizationName: "P8 Estates",
    });
    const other = await registerOwnerAccount({
      name: "Other P8",
      email: "other-p8@rentde.test",
      password: "Password123!",
      organizationName: "Other P8 Estates",
    });

    const prop = await createProperty(owner.organization.id, owner.user.id, {
      name: "Emerald Plaza",
      propertyType: "RESIDENTIAL_BUILDING",
      addressLine1: "55 Koramangala",
      city: "Bengaluru",
      state: "Karnataka",
      pinCode: "560034",
      numberOfFloors: 2,
      totalUnitsTarget: 2,
    });
    const unit = await createUnit(
      owner.organization.id,
      prop.id,
      owner.user.id,
      {
        unitNumber: "202",
        floor: "2nd",
        unitType: "2 BHK",
        defaultRent: 22000,
        defaultDeposit: 60000,
        status: "VACANT",
        allowSharedOccupancy: false,
      }
    );

    const expiryIn20Days = addDaysIST(new Date(), 20).toISOString().slice(0, 10);
    await registerTenant(owner.organization.id, owner.user.id, {
      fullName: "Neha Kulkarni",
      mobileNumber: "9845011223",
      tenancy: {
        propertyId: prop.id,
        unitId: unit.id,
        monthlyRent: 22000,
        moveInDate: "2026-01-01",
        agreementStartDate: "2026-01-01",
        agreementEndDate: expiryIn20Days,
      },
    });

    // Document upload & cross-org isolation
    const uploaded = await uploadOrganizationDocument({
      organizationId: owner.organization.id,
      userId: owner.user.id,
      name: "Signed-Lease.pdf",
      category: "RENTAL_AGREEMENT",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4 sample lease content"),
      propertyId: prop.id,
    });

    const docs = await listDocumentsWithSignedUrls(owner.organization.id);
    expect(docs).toHaveLength(1);
    expect(docs[0].downloadUrl).toContain("sig=");

    await expect(
      getDocumentBuffer(other.organization.id, uploaded.id)
    ).rejects.toThrow();

    // Daily job run 1: generates invoice + agreement expiry alert (30d threshold)
    const job1 = await runDailyAutomationJobs(owner.organization.id);
    expect(job1.skipped).toBe(false);
    expect(job1.summary?.totalInvoicesCreated).toBe(1);
    expect(job1.summary?.totalAgreementAlerts).toBe(1);

    // Daily job run 2 on same day: idempotently skipped!
    const job2 = await runDailyAutomationJobs(owner.organization.id);
    expect(job2.skipped).toBe(true);

    // Reports & exports
    const occReport = await generateReport(owner.organization.id, {
      type: "occupancy",
    });
    expect(occReport.rows).toHaveLength(1);
    expect(exportReportCsv(occReport)).toContain("Emerald Plaza");
    const xlsxBuf = await exportReportExcel(occReport);
    expect(xlsxBuf.byteLength).toBeGreaterThan(100);
    const pdfBuf = await exportReportPdf(occReport);
    expect(pdfBuf.subarray(0, 4).toString()).toBe("%PDF");
  });
});
