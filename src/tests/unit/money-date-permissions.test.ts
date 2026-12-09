import { describe, expect, it } from "vitest";
import {
  addMoney,
  subMoney,
  mulMoney,
  formatINR,
  roundMoney,
  compareMoney,
} from "@/lib/utils/money";
import {
  computeDueDateForMonth,
  formatDateIN,
  getBillingPeriodKey,
} from "@/lib/utils/date";
import { hasPermission } from "@/lib/permissions";

describe("Money & INR Decimal Precision", () => {
  it("avoids floating point errors on 0.1 + 0.2", () => {
    const res = addMoney("0.10", "0.20");
    expect(res.toString()).toBe("0.3");
    expect(roundMoney(res).toFixed(2)).toBe("0.30");
  });

  it("handles partial payment subtraction accurately", () => {
    const total = "15000.00";
    const p1 = "10000.00";
    const remaining = subMoney(total, p1);
    expect(remaining.toFixed(2)).toBe("5000.00");
    const finalRemaining = subMoney(remaining, "5000.00");
    expect(compareMoney(finalRemaining, 0)).toBe(0);
  });

  it("calculates percentage revision accurately", () => {
    const current = "15000.00";
    const increase = mulMoney(current, "0.10");
    expect(addMoney(current, increase).toFixed(2)).toBe("16500.00");
  });

  it("formats INR cleanly", () => {
    expect(formatINR(15000)).toBe("₹15,000");
    expect(formatINR(150000)).toBe("₹1,50,000");
    expect(formatINR("15250.50")).toBe("₹15,250.50");
  });
});

describe("IST Date & Billing Period Rules", () => {
  it("handles leap year Feb 29 clamping for day 31", () => {
    const leapFeb = computeDueDateForMonth(2024, 1, 31);
    expect(formatDateIN(leapFeb)).toBe("29/02/2024");

    const nonLeapFeb = computeDueDateForMonth(2025, 1, 31);
    expect(formatDateIN(nonLeapFeb)).toBe("28/02/2025");

    const april = computeDueDateForMonth(2026, 3, 31);
    expect(formatDateIN(april)).toBe("30/04/2026");
  });

  it("computes monthly and quarterly billing keys in IST", () => {
    const d = new Date("2026-12-09T12:00:00Z");
    expect(getBillingPeriodKey(d, "MONTHLY")).toBe("2026-12");
    expect(getBillingPeriodKey(d, "QUARTERLY")).toBe("2026-Q4");
  });
});

describe("RBAC Permission Matrix", () => {
  it("grants owner full permissions and restricts read-only staff", () => {
    expect(hasPermission("OWNER", "payments:reverse")).toBe(true);
    expect(hasPermission("OWNER", "org:manage")).toBe(true);
    expect(hasPermission("ACCOUNTANT", "payments:reverse")).toBe(true);
    expect(hasPermission("ACCOUNTANT", "properties:write")).toBe(false);
    expect(hasPermission("READ_ONLY", "properties:read")).toBe(true);
    expect(hasPermission("READ_ONLY", "payments:write")).toBe(false);
  });
});
