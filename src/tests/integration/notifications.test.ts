import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startTestDatabase, type TestDbHandle } from "@/tests/helpers/test-db";

let handle: TestDbHandle;

describe("Phase 7 Integration: Notifications, Opt-out & Unconfigured Provider Honesty", () => {
  beforeAll(async () => {
    handle = await startTestDatabase();
  });

  afterAll(async () => {
    await handle.stop();
  });

  it("delivers IN_APP, marks unconfigured external channels as SKIPPED_UNCONFIGURED, and respects tenant opt-out", async () => {
    const { registerOwnerAccount } = await import("@/services/auth.service");
    const { registerTenant } = await import("@/services/tenant.service");
    const {
      createAndDispatchNotification,
      renderNotificationTemplate,
    } = await import("@/services/notification.service");

    const rendered = renderNotificationTemplate(
      "Hello {{tenantName}}, rent is {{amount}}",
      { tenantName: "Rahul", amount: "₹15,000" }
    );
    expect(rendered).toBe("Hello Rahul, rent is ₹15,000");

    const owner = await registerOwnerAccount({
      name: "Owner P7",
      email: "owner-p7@rentde.test",
      password: "Password123!",
      organizationName: "P7 Estates",
    });

    const { tenant } = await registerTenant(
      owner.organization.id,
      owner.user.id,
      {
        fullName: "OptOut Tenant",
        mobileNumber: "9811122233",
        email: "optout@example.in",
        whatsappOptIn: false,
      }
    );

    const inApp = await createAndDispatchNotification({
      organizationId: owner.organization.id,
      userId: owner.user.id,
      tenantId: tenant.id,
      type: "RENT_DUE",
      channel: "IN_APP",
      recipientName: tenant.fullName,
      message: "Rent due reminder",
    });
    expect(inApp.status).toBe("DELIVERED");

    const emailNoKey = await createAndDispatchNotification({
      organizationId: owner.organization.id,
      userId: owner.user.id,
      tenantId: tenant.id,
      type: "RENT_DUE",
      channel: "EMAIL",
      recipientName: tenant.fullName,
      recipientAddress: tenant.email,
      message: "Rent due email",
    });
    expect(emailNoKey.status).toBe("SKIPPED_UNCONFIGURED");

    const waOptOut = await createAndDispatchNotification({
      organizationId: owner.organization.id,
      userId: owner.user.id,
      tenantId: tenant.id,
      type: "RENT_DUE",
      channel: "WHATSAPP",
      recipientName: tenant.fullName,
      recipientAddress: tenant.mobileNumber,
      message: "Rent due whatsapp",
    });
    expect(waOptOut.status).toBe("FAILED");
    expect(waOptOut.errorMessage).toContain("opted out");
  });
});
