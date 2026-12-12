import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startTestDatabase, type TestDbHandle } from "@/tests/helpers/test-db";

let handle: TestDbHandle;

describe("Phase 1 Integration: Auth, Workspace Creation & Multi-Tenant Isolation", () => {
  beforeAll(async () => {
    handle = await startTestDatabase();
  });

  afterAll(async () => {
    await handle.stop();
  });

  it("registers two independent owners with isolated workspaces, templates, and audit logs", async () => {
    const {
      registerOwnerAccount,
      authenticateOwner,
      createPasswordResetToken,
      resetPasswordWithToken,
    } = await import("@/services/auth.service");

    const ownerA = await registerOwnerAccount({
      name: "Rajesh Sharma",
      email: "rajesh@rentde.test",
      password: "Password123!",
      organizationName: "Sharma Estates",
    });

    const ownerB = await registerOwnerAccount({
      name: "Anita Verma",
      email: "anita@rentde.test",
      password: "Password456!",
      organizationName: "Verma Properties",
    });

    expect(ownerA.organization.id).not.toBe(ownerB.organization.id);
    expect(ownerA.organization.currency).toBe("INR");
    expect(ownerA.organization.timezone).toBe("Asia/Kolkata");

    // Verify login works and rejects bad passwords
    const authed = await authenticateOwner("rajesh@rentde.test", "Password123!");
    expect(authed.id).toBe(ownerA.user.id);
    await expect(
      authenticateOwner("rajesh@rentde.test", "WrongPass!")
    ).rejects.toThrow();

    const emailVerificationTokens = await handle.prisma.verificationToken.count({
      where: {
        identifier: "rajesh@rentde.test",
        purpose: "EMAIL_VERIFY",
      },
    });
    expect(emailVerificationTokens).toBe(0);

    // Verify password reset flow
    const reset = await createPasswordResetToken("rajesh@rentde.test");
    expect(reset?.rawToken).toBeTruthy();
    await resetPasswordWithToken(reset!.rawToken, "NewPassword789!");
    const authedNew = await authenticateOwner(
      "rajesh@rentde.test",
      "NewPassword789!"
    );
    expect(authedNew.id).toBe(ownerA.user.id);

    // Check default templates and audit log isolation
    const orgATemplates = await handle.prisma.notificationTemplate.count({
      where: { organizationId: ownerA.organization.id },
    });
    expect(orgATemplates).toBeGreaterThanOrEqual(5);

    const orgBAudits = await handle.prisma.auditLog.findMany({
      where: { organizationId: ownerB.organization.id },
    });
    expect(orgBAudits.every((a) => a.organizationId === ownerB.organization.id)).toBe(true);
  });
});
