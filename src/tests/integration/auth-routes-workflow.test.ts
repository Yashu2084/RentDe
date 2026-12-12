import { NextRequest } from "next/server";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { startTestDatabase, type TestDbHandle } from "@/tests/helpers/test-db";
import { resetRateLimitForTests } from "@/lib/utils/rate-limit";

// In-memory cookie jar simulating browser cookie persistence across requests
const cookieJar = new Map<string, { value: string; options?: Record<string, unknown> }>();

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => {
      const entry = cookieJar.get(name);
      return entry ? { name, value: entry.value } : undefined;
    },
    set: (name: string, value: string, options?: Record<string, unknown>) => {
      if (options?.maxAge === 0 || value === "") {
        cookieJar.delete(name);
      } else {
        cookieJar.set(name, { value, options });
      }
    },
    delete: (name: string) => {
      cookieJar.delete(name);
    },
  }),
}));

let handle: TestDbHandle;

function jsonRequest(url: string, method: string, body?: unknown, ip = "203.0.113.10") {
  return new NextRequest(url, {
    method,
    headers: {
      "content-type": "application/json",
      "x-forwarded-for": ip,
      "user-agent": "vitest-browser-sim",
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

describe("Production Auth Workflow, Session Security & Multi-Tenant Isolation", () => {
  beforeAll(async () => {
    handle = await startTestDatabase();
  });

  afterAll(async () => {
    await handle.stop();
  });

  beforeEach(() => {
    cookieJar.clear();
    resetRateLimitForTests();
  });

  it("executes full registration, duplicate prevention, login, refresh, logout, brute-force protection, and cross-tenant isolation", async () => {
    const { POST: registerPost } = await import("@/app/api/auth/register/route");
    const { POST: loginPost } = await import("@/app/api/auth/login/route");
    const { POST: logoutPost } = await import("@/app/api/auth/logout/route");
    const { GET: meGet } = await import("@/app/api/auth/me/route");
    const { GET: dashboardGet } = await import("@/app/api/dashboard/route");
    const { GET: propertiesGet, POST: propertiesPost } = await import(
      "@/app/api/properties/route"
    );
    const { GET: propertyDetailGet } = await import(
      "@/app/api/properties/[id]/route"
    );
    const { SESSION_COOKIE_NAME, getAuthSecret } = await import("@/lib/auth");

    // 0. Unauthenticated access to protected endpoints is rejected
    const unauthMe = await meGet();
    expect(unauthMe.status).toBe(401);
    const unauthDash = await dashboardGet(
      new NextRequest("http://localhost:3000/api/dashboard")
    );
    expect(unauthDash.status).toBe(401);

    // 1. Server rejects invalid email, empty required fields, short password, and mismatched confirmPassword
    const invalidEmailRes = await registerPost(
      jsonRequest("http://localhost:3000/api/auth/register", "POST", {
        name: "Owner One",
        email: "not-an-email",
        password: "StrongPassword123!",
        confirmPassword: "StrongPassword123!",
      })
    );
    expect(invalidEmailRes.status).toBe(400);
    const invalidEmailData = await invalidEmailRes.json();
    expect(invalidEmailData.fieldErrors?.email).toBeTruthy();

    const emptyRequiredRes = await registerPost(
      jsonRequest("http://localhost:3000/api/auth/register", "POST", {
        name: " ",
        email: "",
        password: "",
        confirmPassword: "",
      })
    );
    expect(emptyRequiredRes.status).toBe(400);
    const emptyRequiredData = await emptyRequiredRes.json();
    expect(emptyRequiredData.fieldErrors?.name).toBeTruthy();

    const shortPwRes = await registerPost(
      jsonRequest("http://localhost:3000/api/auth/register", "POST", {
        name: "Owner One",
        email: "owner1@rentde.test",
        password: "short",
        confirmPassword: "short",
      })
    );
    expect(shortPwRes.status).toBe(400);
    const shortPwData = await shortPwRes.json();
    expect(shortPwData.fieldErrors?.password).toBeTruthy();

    const mismatchRes = await registerPost(
      jsonRequest("http://localhost:3000/api/auth/register", "POST", {
        name: "Owner One",
        email: "owner1@rentde.test",
        password: "StrongPassword123!",
        confirmPassword: "DifferentPassword123!",
      })
    );
    expect(mismatchRes.status).toBe(400);
    const mismatchData = await mismatchRes.json();
    expect(mismatchData.fieldErrors?.confirmPassword).toBeTruthy();

    // Malformed JSON is rejected safely with 400
    const badJsonRes = await registerPost(
      new NextRequest("http://localhost:3000/api/auth/register", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "203.0.113.10",
        },
        body: "{bad-json",
      })
    );
    expect(badJsonRes.status).toBe(400);

    // Optional fields passed as empty strings are handled cleanly (201)
    const emptyOptRes = await registerPost(
      jsonRequest("http://localhost:3000/api/auth/register", "POST", {
        name: "Optional Owner",
        organizationName: "",
        phone: "   ",
        email: "opt-owner@rentde.test",
        password: "StrongPassword123!",
        confirmPassword: "StrongPassword123!",
      })
    );
    expect(emptyOptRes.status).toBe(201);
    cookieJar.clear();

    // 2. Register a new owner successfully and verify PostgreSQL persistence
    const regRes = await registerPost(
      jsonRequest("http://localhost:3000/api/auth/register", "POST", {
        name: "Owner One",
        organizationName: "One Estates",
        email: "owner1@rentde.test",
        password: "StrongPassword123!",
        confirmPassword: "StrongPassword123!",
      })
    );
    expect(regRes.status).toBe(201);
    const regData = await regRes.json();
    expect(regData.user.email).toBe("owner1@rentde.test");
    expect(regData.user.passwordHash).toBeUndefined();

    const storedUser = await handle.prisma.user.findUnique({
      where: { email: "owner1@rentde.test" },
    });
    expect(storedUser).not.toBeNull();
    expect(storedUser!.passwordHash).toBeTruthy();
    expect(storedUser!.passwordHash).not.toBe("StrongPassword123!");

    const sessionCookie = cookieJar.get(SESSION_COOKIE_NAME);
    expect(sessionCookie?.value).toBeTruthy();
    expect(sessionCookie?.options?.httpOnly).toBe(true);
    expect(sessionCookie?.options?.sameSite).toBe("lax");

    // 3. Duplicate email registration returns 409 and creates no duplicate user
    const dupRes = await registerPost(
      jsonRequest("http://localhost:3000/api/auth/register", "POST", {
        name: "Duplicate Owner",
        email: "OWNER1@rentde.test",
        password: "AnotherPassword123!",
        confirmPassword: "AnotherPassword123!",
      })
    );
    expect(dupRes.status).toBe(409);
    const userCount = await handle.prisma.user.count({
      where: { email: "owner1@rentde.test" },
    });
    expect(userCount).toBe(1);

    // Create a property owned by Owner 1 while authenticated
    const createPropRes = await propertiesPost(
      jsonRequest("http://localhost:3000/api/properties", "POST", {
        name: "Owner One Residency",
        propertyType: "APARTMENT",
        addressLine1: "10 MG Road",
        city: "Bengaluru",
        state: "Karnataka",
        pinCode: "560001",
      })
    );
    expect(createPropRes.status).toBe(201);
    const { property: owner1Property } = await createPropRes.json();

    // 4. Logout invalidates session in DB & clears cookie; protected endpoints reject
    const logoutRes = await logoutPost();
    expect(logoutRes.status).toBe(200);
    expect(cookieJar.get(SESSION_COOKIE_NAME)).toBeUndefined();

    const afterLogoutMe = await meGet();
    expect(afterLogoutMe.status).toBe(401);
    const afterLogoutDash = await dashboardGet(
      new NextRequest("http://localhost:3000/api/dashboard")
    );
    expect(afterLogoutDash.status).toBe(401);

    // 5. Login with incorrect password fails with 401 and sets no cookie
    const badLoginRes = await loginPost(
      jsonRequest("http://localhost:3000/api/auth/login", "POST", {
        email: "owner1@rentde.test",
        password: "WrongPassword!",
      })
    );
    expect(badLoginRes.status).toBe(401);
    expect(cookieJar.get(SESSION_COOKIE_NAME)).toBeUndefined();

    // 6. Login with valid credentials succeeds and restores session
    const goodLoginRes = await loginPost(
      jsonRequest("http://localhost:3000/api/auth/login", "POST", {
        email: "owner1@rentde.test",
        password: "StrongPassword123!",
      })
    );
    expect(goodLoginRes.status).toBe(200);
    expect(cookieJar.get(SESSION_COOKIE_NAME)?.value).toBeTruthy();

    // 7. Refresh / subsequent request verifies session persists
    const refreshMe = await meGet();
    expect(refreshMe.status).toBe(200);
    const refreshData = await refreshMe.json();
    expect(refreshData.user.email).toBe("owner1@rentde.test");
    expect(refreshData.organization.name).toBe("One Estates");

    // 8. Register Owner 2 and verify Owner 2 cannot access Owner 1's property
    cookieJar.clear();
    const owner2Reg = await registerPost(
      jsonRequest(
        "http://localhost:3000/api/auth/register",
        "POST",
        {
          name: "Owner Two",
          organizationName: "Two Holdings",
          email: "owner2@rentde.test",
          password: "StrongPassword456!",
          confirmPassword: "StrongPassword456!",
        },
        "203.0.113.20"
      )
    );
    expect(owner2Reg.status).toBe(201);

    const owner2PropsRes = await propertiesGet(
      new NextRequest("http://localhost:3000/api/properties")
    );
    expect(owner2PropsRes.status).toBe(200);
    const owner2PropsData = await owner2PropsRes.json();
    expect(owner2PropsData.properties).toHaveLength(0);

    const crossTenantDetailRes = await propertyDetailGet(
      new NextRequest(`http://localhost:3000/api/properties/${owner1Property.id}`),
      { params: Promise.resolve({ id: owner1Property.id }) }
    );
    expect(crossTenantDetailRes.status).toBe(404);

    // 9. Brute-force protection triggers 429 with Retry-After
    cookieJar.clear();
    let throttledStatus = 0;
    let retryAfterHeader: string | null = null;
    for (let i = 0; i < 12; i++) {
      const attempt = await loginPost(
        jsonRequest(
          "http://localhost:3000/api/auth/login",
          "POST",
          {
            email: "owner2@rentde.test",
            password: "WrongPassword!",
          },
          `198.51.100.${i + 1}`
        )
      );
      if (attempt.status === 429) {
        throttledStatus = attempt.status;
        retryAfterHeader = attempt.headers.get("retry-after");
        break;
      }
    }
    expect(throttledStatus).toBe(429);
    expect(Number(retryAfterHeader)).toBeGreaterThan(0);

    // 10. Production fails closed when AUTH_SECRET is missing
    const prevEnv = process.env.NODE_ENV;
    const prevSecret = process.env.AUTH_SECRET;
    try {
      (process.env as Record<string, string | undefined>).NODE_ENV = "production";
      delete process.env.AUTH_SECRET;
      expect(() => getAuthSecret()).toThrow();
    } finally {
      (process.env as Record<string, string | undefined>).NODE_ENV = prevEnv;
      process.env.AUTH_SECRET = prevSecret;
    }
  });
});
