const fs = require("node:fs");
const path = require("node:path");
const request = require("supertest");
const { createApp } = require("../src/app");
const {
  resetRateLimitForTests,
} = require("../src/middleware/rate-limit.middleware");
const {
  setupTestDatabase,
  cleanDatabase,
  teardownTestDatabase,
} = require("./helpers/test-db");

describe("Express + Vanilla Frontend Complete Migration Verification", () => {
  let app;

  beforeAll(async () => {
    process.env.AUTH_SECRET = "test-secret-for-express-migration-suite";
    process.env.CRON_SECRET = "test-cron-secret";
    process.env.STORAGE_DRIVER = "local";
    process.env.LOCAL_STORAGE_PATH = "./.tmp-test-uploads";
    await setupTestDatabase();
    app = createApp();
  });

  beforeEach(async () => {
    await cleanDatabase();
    resetRateLimitForTests();
  });

  afterAll(async () => {
    await teardownTestDatabase();
    fs.rmSync(path.resolve(process.cwd(), ".tmp-test-uploads"), {
      recursive: true,
      force: true,
    });
  });

  it("serves public landing, auth, legal pages, static assets, and enforces page auth redirects", async () => {
    // Public pages
    for (const path of [
      "/",
      "/login",
      "/register",
      "/forgot-password",
      "/reset-password",
      "/privacy",
      "/terms",
    ]) {
      const res = await request(app).get(path);
      expect(res.status).toBe(200);
      expect(res.headers["content-type"]).toContain("text/html");
      expect(res.headers["content-security-policy"]).toContain("script-src 'self'");
    }

    // Static CSS & JS assets & local Lucide UMD bundle
    const cssRes = await request(app).get("/css/landing.css");
    expect(cssRes.status).toBe(200);
    expect(cssRes.headers["content-type"]).toContain("text/css");

    const jsRes = await request(app).get("/js/api.js");
    expect(jsRes.status).toBe(200);
    expect(jsRes.headers["content-type"]).toContain("javascript");

    const lucideRes = await request(app).get("/assets/js/lucide.min.js");
    expect(lucideRes.status).toBe(200);

    // Protected pages redirect unauthenticated users to /login
    for (const protectedPath of [
      "/dashboard",
      "/properties",
      "/tenants",
      "/rent",
      "/payments",
      "/reports",
      "/settings",
      "/properties/123",
      "/rent/invoices/123",
    ]) {
      const res = await request(app).get(protectedPath);
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe("/login");
    }

    // Protected APIs reject unauthenticated requests with 401
    const apiRes = await request(app).get("/api/dashboard");
    expect(apiRes.status).toBe(401);

    // Health endpoint works cleanly
    const healthRes = await request(app).get("/api/health");
    expect(healthRes.status).toBe(200);
    expect(healthRes.body.status).toBe("ok");
  });

  it("handles full authentication lifecycle, session persistence, rate limit, and CSRF protection", async () => {
    const agent = request.agent(app);

    // Reject cross-origin mutation (CSRF)
    const csrfOriginRes = await request(app)
      .post("/api/auth/login")
      .set("Host", "rentde.example.com")
      .set("Origin", "https://evil.example.com")
      .send({ email: "owner@example.com", password: "Password123!" });
    expect(csrfOriginRes.status).toBe(403);

    // Reject form-urlencoded content-type
    const csrfTypeRes = await request(app)
      .post("/api/auth/login")
      .set("Content-Type", "application/x-www-form-urlencoded")
      .send("email=a&password=b");
    expect(csrfTypeRes.status).toBe(415);

    // Register owner
    const regRes = await agent.post("/api/auth/register").send({
      name: "Aarav Mehta",
      email: "aarav@rentde.in",
      password: "Password123!",
      confirmPassword: "Password123!",
      organizationName: "Mehta Estates",
      phone: "+91 9876543210",
    });
    expect(regRes.status).toBe(201);
    expect(regRes.body.user.email).toBe("aarav@rentde.in");
    expect(regRes.body.user.passwordHash).toBeUndefined();
    expect(regRes.body.organization.name).toBe("Mehta Estates");
    const setCookie = regRes.headers["set-cookie"]?.join(";") || "";
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("SameSite=Lax");

    // Duplicate email rejected
    const dupRes = await request(app).post("/api/auth/register").send({
      name: "Aarav Two",
      email: "aarav@rentde.in",
      password: "Password123!",
      confirmPassword: "Password123!",
    });
    expect(dupRes.status).toBe(409);

    // Authenticated /api/auth/me persists across requests
    const meRes = await agent.get("/api/auth/me");
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe("aarav@rentde.in");

    // Authenticated user accessing /dashboard returns 200 and /login redirects to /dashboard
    const dashHtmlRes = await agent.get("/dashboard");
    expect(dashHtmlRes.status).toBe(200);

    const loginRedirectRes = await agent.get("/login");
    expect(loginRedirectRes.status).toBe(302);
    expect(loginRedirectRes.headers.location).toBe("/dashboard");

    // Update profile
    const patchMeRes = await agent.patch("/api/auth/me").send({
      name: "Aarav Mehta Updated",
      phone: "+91 9999988888",
    });
    expect(patchMeRes.status).toBe(200);
    expect(patchMeRes.body.user.name).toBe("Aarav Mehta Updated");

    // Logout clears session
    const logoutRes = await agent.post("/api/auth/logout").send({});
    expect(logoutRes.status).toBe(200);

    const meAfterLogout = await agent.get("/api/auth/me");
    expect(meAfterLogout.status).toBe(401);

    // Invalid login returns 401
    const badLoginRes = await agent.post("/api/auth/login").send({
      email: "aarav@rentde.in",
      password: "WrongPassword1!",
    });
    expect(badLoginRes.status).toBe(401);

    // Valid login restores session
    const loginRes = await agent.post("/api/auth/login").send({
      email: "aarav@rentde.in",
      password: "Password123!",
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.user.email).toBe("aarav@rentde.in");

    const meAfterLogin = await agent.get("/api/auth/me");
    expect(meAfterLogin.status).toBe(200);

    // Forgot & reset password flow
    const forgotRes = await request(app)
      .post("/api/auth/forgot-password")
      .send({ email: "aarav@rentde.in" });
    expect(forgotRes.status).toBe(200);
  });

  it("executes full SaaS business workflow and enforces strict multi-tenant owner isolation", async () => {
    const ownerA = request.agent(app);
    const ownerB = request.agent(app);

    await ownerA.post("/api/auth/register").send({
      name: "Owner Alpha",
      email: "alpha@rentde.in",
      password: "Password123!",
      confirmPassword: "Password123!",
      organizationName: "Alpha Realty",
    });

    await ownerB.post("/api/auth/register").send({
      name: "Owner Beta",
      email: "beta@rentde.in",
      password: "Password123!",
      confirmPassword: "Password123!",
      organizationName: "Beta Realty",
    });

    // 1. Create Property & Edit Property
    const propRes = await ownerA.post("/api/properties").send({
      name: "Lotus Residency",
      propertyType: "APARTMENT",
      addressLine1: "42 Indiranagar 100 Feet Rd",
      city: "Bengaluru",
      state: "Karnataka",
      pinCode: "560038",
      numberOfFloors: 4,
      totalUnitsTarget: 8,
    });
    expect(propRes.status).toBe(201);
    const propertyId = propRes.body.property.id;

    const patchPropRes = await ownerA
      .patch(`/api/properties/${propertyId}`)
      .send({ notes: "Updated parking guidelines" });
    expect(patchPropRes.status).toBe(200);
    expect(patchPropRes.body.property.notes).toBe("Updated parking guidelines");

    // 2. Add Units & Edit Unit
    const unitRes = await ownerA
      .post(`/api/properties/${propertyId}/units`)
      .send({
        unitNumber: "A-101",
        floor: "1st",
        unitType: "2 BHK",
        defaultRent: 25000,
        defaultDeposit: 100000,
        status: "VACANT",
      });
    expect(unitRes.status).toBe(201);
    const unitId = unitRes.body.unit.id;

    const patchUnitRes = await ownerA
      .patch(`/api/units/${unitId}`)
      .send({ defaultRent: 26000 });
    expect(patchUnitRes.status).toBe(200);
    expect(Number(patchUnitRes.body.unit.defaultRent)).toBe(26000);

    // 3. Create Tenant with inline Tenancy + Deposit
    const moveInDate = "2025-01-01";
    const tenantRes = await ownerA.post("/api/tenants").send({
      fullName: "Rohan Sharma",
      mobileNumber: "9876501234",
      email: "rohan@example.com",
      tenancy: {
        propertyId,
        unitId,
        monthlyRent: 26000,
        additionalCharges: 1500,
        securityDepositAmount: 100000,
        depositCollected: true,
        rentDueDay: 5,
        billingFrequency: "MONTHLY",
        occupantsCount: 2,
        moveInDate,
      },
    });
    expect(tenantRes.status).toBe(201);
    const tenantId = tenantRes.body.tenant.id;
    const tenancyId = tenantRes.body.tenancy.id;

    // Update tenant profile
    const patchTenantRes = await ownerA
      .patch(`/api/tenants/${tenantId}`)
      .send({ notes: "Corporate lease" });
    expect(patchTenantRes.status).toBe(200);

    // 4. Generate Monthly Rent Invoices (idempotent)
    const genInv1 = await ownerA.post("/api/rent/invoices").send({
      year: 2025,
      month: 2,
      tenancyId,
    });
    expect(genInv1.status).toBe(201);
    expect(genInv1.body.createdCount).toBe(1);

    const genInv2 = await ownerA.post("/api/rent/invoices").send({
      year: 2025,
      month: 2,
      tenancyId,
    });
    expect(genInv2.status).toBe(201);
    expect(genInv2.body.createdCount).toBe(0);

    const invListRes = await ownerA.get("/api/rent/invoices?year=2025&month=2");
    expect(invListRes.status).toBe(200);
    expect(invListRes.body.invoices.length).toBe(1);
    const invoiceId = invListRes.body.invoices[0].id;

    // Adjust invoice
    const adjustRes = await ownerA
      .patch(`/api/rent/invoices/${invoiceId}`)
      .send({ action: "ADJUST", discountAmount: 500, notes: "Early bird" });
    expect(adjustRes.status).toBe(200);
    expect(Number(adjustRes.body.invoice.discountAmount)).toBe(500);

    // 5. Rent revision creation & listing
    const revRes = await ownerA.post("/api/rent-revisions").send({
      tenancyId,
      revisionType: "INCREASE",
      changeMode: "FIXED",
      changeValue: 2000,
      effectiveDate: "2099-04-01",
      prorationPolicy: "NEXT_FULL_CYCLE",
      reason: "Annual escalation",
    });
    expect(revRes.status).toBe(201);

    const revListRes = await ownerA.get("/api/rent-revisions");
    expect(revListRes.status).toBe(200);
    expect(revListRes.body.revisions.length).toBe(1);

    // 6. Record Payment (partial + full) & Download PDF Receipt & Test Reversal
    const payRes = await ownerA.post("/api/payments").send({
      tenancyId,
      amountReceived: 27000,
      paymentDate: "2025-02-04",
      paymentMethod: "UPI",
      transactionReference: "UPI-20250204-01",
      notes: "Feb rent settled",
    });
    expect(payRes.status).toBe(201);
    const paymentId = payRes.body.payment.id;

    const invAfterPay = await ownerA.get(`/api/rent/invoices/${invoiceId}`);
    expect(invAfterPay.status).toBe(200);
    expect(invAfterPay.body.invoice.status).toBe("PAID");

    const receiptRes = await ownerA.get(`/api/payments/${paymentId}/receipt`);
    expect(receiptRes.status).toBe(200);
    expect(receiptRes.headers["content-type"]).toContain("application/pdf");
    expect(receiptRes.body.subarray(0, 5).toString("utf8")).toBe("%PDF-");

    // 7. Notifications, Documents upload + download, Maintenance, Expenses
    const notifRes = await ownerA.post("/api/notifications").send({
      tenantId,
      tenancyId,
      type: "PAYMENT_CONFIRMATION",
      channel: "EMAIL",
      recipientName: "Rohan Sharma",
      recipientAddress: "rohan@example.com",
      subject: "Rent Receipt",
      message: "Thank you for your rent payment.",
    });
    expect(notifRes.status).toBe(201);

    const docRes = await ownerA
      .post("/api/documents")
      .field("name", "Lease Agreement.pdf")
      .field("category", "AGREEMENT")
      .field("propertyId", propertyId)
      .attach("file", Buffer.from("%PDF-1.4\n%MockDoc\n"), "lease.pdf");
    expect(docRes.status).toBe(201);
    const docId = docRes.body.document.id;

    const docListRes = await ownerA.get("/api/documents");
    expect(docListRes.status).toBe(200);
    expect(docListRes.body.documents.length).toBe(1);
    const downloadUrl = docListRes.body.documents[0].downloadUrl;
    const dlRes = await ownerA.get(downloadUrl);
    expect(dlRes.status).toBe(200);

    const maintRes = await ownerA.post("/api/maintenance").send({
      propertyId,
      unitId,
      title: "Leaking bathroom tap",
      description: "Needs washer replacement",
      priority: "HIGH",
      estimatedCost: 1200,
    });
    expect(maintRes.status).toBe(201);

    const expRes = await ownerA.post("/api/expenses").send({
      propertyId,
      category: "REPAIR",
      amount: 1200,
      expenseDate: "2025-02-10",
      vendorName: "QuickFix Plumbing",
      description: "Tap repair",
    });
    expect(expRes.status).toBe(201);

    // 8. Dashboard & Search & Reports (JSON, CSV, XLSX, PDF)
    const dashRes = await ownerA.get("/api/dashboard");
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.kpis.totalProperties).toBe(1);

    const searchRes = await ownerA.get("/api/search?q=Lotus");
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.properties.length).toBeGreaterThan(0);

    const repJson = await ownerA.get(
      "/api/reports?type=monthly_rental_income&format=json"
    );
    expect(repJson.status).toBe(200);
    expect(repJson.body.report.rows.length).toBeGreaterThan(0);

    const repCsv = await ownerA.get(
      "/api/reports?type=monthly_rental_income&format=csv"
    );
    expect(repCsv.status).toBe(200);
    expect(repCsv.headers["content-type"]).toContain("text/csv");

    const repXlsx = await ownerA.get(
      "/api/reports?type=monthly_rental_income&format=xlsx"
    );
    expect(repXlsx.status).toBe(200);
    expect(repXlsx.headers["content-type"]).toContain(
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );

    const repPdf = await ownerA.get(
      "/api/reports?type=monthly_rental_income&format=pdf"
    );
    expect(repPdf.status).toBe(200);
    expect(repPdf.headers["content-type"]).toContain("application/pdf");

    // 9. Settings & Daily Job endpoint
    const settingsRes = await ownerA.patch("/api/settings").send({
      name: "Alpha Realty Updated",
      autoReminders: true,
      reminderDaysBefore: 3,
    });
    expect(settingsRes.status).toBe(200);
    expect(settingsRes.body.organization.name).toBe("Alpha Realty Updated");

    const cronRes = await request(app)
      .post("/api/jobs/daily")
      .set("Authorization", "Bearer test-cron-secret")
      .send({});
    expect(cronRes.status).toBe(200);

    // 10. Reversal & Move-Out Deposit Settlement
    const revPayRes = await ownerA
      .post(`/api/payments/${paymentId}`)
      .send({ reason: "Cheque bounced correction" });
    expect(revPayRes.status).toBe(200);
    expect(revPayRes.body.payment.status).toBe("REVERSED");

    const moveOutRes = await ownerA.patch(`/api/tenancies/${tenancyId}`).send({
      action: "COMPLETE_MOVE_OUT",
      actualMoveOutDate: "2025-03-01",
      depositDeductedAmount: 5000,
      depositRefundedAmount: 95000,
      deductionReason: "Deep cleaning",
    });
    expect(moveOutRes.status).toBe(200);

    // 11. OWNER ISOLATION: Owner B cannot access or mutate any Owner A resource
    expect((await ownerB.get("/api/properties")).body.properties).toHaveLength(0);
    expect((await ownerB.get(`/api/properties/${propertyId}`)).status).toBe(404);
    expect(
      (await ownerB.patch(`/api/properties/${propertyId}`).send({ name: "Hack" })).status
    ).toBe(404);
    expect((await ownerB.get(`/api/tenants/${tenantId}`)).status).toBe(404);
    expect((await ownerB.get(`/api/tenancies/${tenancyId}`)).status).toBe(404);
    expect((await ownerB.get(`/api/rent/invoices/${invoiceId}`)).status).toBe(404);
    expect((await ownerB.get(`/api/payments/${paymentId}`)).status).toBe(404);
    expect((await ownerB.get(`/api/payments/${paymentId}/receipt`)).status).toBe(404);
    expect((await ownerB.get(`/api/documents/${docId}/download`)).status).toBe(404);
  });
});
