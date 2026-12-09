import { Prisma } from "@prisma/client";

export type MoneyInput = Prisma.Decimal | number | string;

export function toDecimal(value: MoneyInput | null | undefined): Prisma.Decimal {
  if (value === null || value === undefined || value === "") {
    return new Prisma.Decimal(0);
  }
  return new Prisma.Decimal(value);
}

export function roundMoney(value: MoneyInput): Prisma.Decimal {
  return toDecimal(value).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
}

export function addMoney(a: MoneyInput, b: MoneyInput): Prisma.Decimal {
  return roundMoney(toDecimal(a).plus(toDecimal(b)));
}

export function subMoney(a: MoneyInput, b: MoneyInput): Prisma.Decimal {
  return roundMoney(toDecimal(a).minus(toDecimal(b)));
}

export function mulMoney(a: MoneyInput, b: MoneyInput): Prisma.Decimal {
  return roundMoney(toDecimal(a).times(toDecimal(b)));
}

export function divMoney(a: MoneyInput, b: MoneyInput): Prisma.Decimal {
  const divisor = toDecimal(b);
  if (divisor.isZero()) {
    throw new Error("Division by zero in financial calculation");
  }
  return toDecimal(a).dividedBy(divisor);
}

export function minMoney(a: MoneyInput, b: MoneyInput): Prisma.Decimal {
  const da = roundMoney(a);
  const db = roundMoney(b);
  return da.lessThanOrEqualTo(db) ? da : db;
}

export function maxMoney(a: MoneyInput, b: MoneyInput): Prisma.Decimal {
  const da = roundMoney(a);
  const db = roundMoney(b);
  return da.greaterThanOrEqualTo(db) ? da : db;
}

export function isMoneyZero(value: MoneyInput): boolean {
  return roundMoney(value).isZero();
}

export function isMoneyPositive(value: MoneyInput): boolean {
  return roundMoney(value).greaterThan(0);
}

export function compareMoney(a: MoneyInput, b: MoneyInput): -1 | 0 | 1 {
  const da = roundMoney(a);
  const db = roundMoney(b);
  if (da.lessThan(db)) return -1;
  if (da.greaterThan(db)) return 1;
  return 0;
}

export function sumMoney(values: MoneyInput[]): Prisma.Decimal {
  return values.reduce<Prisma.Decimal>(
    (acc, val) => addMoney(acc, val),
    new Prisma.Decimal(0)
  );
}

export function formatINR(
  value: MoneyInput | null | undefined,
  options?: { showDecimals?: boolean }
): string {
  const num = Number(roundMoney(value ?? 0).toString());
  const showDecimals = options?.showDecimals ?? num % 1 !== 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(num);
}

export function decimalToNumber(value: MoneyInput | null | undefined): number {
  return Number(roundMoney(value ?? 0).toString());
}
