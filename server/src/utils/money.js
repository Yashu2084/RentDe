const { Prisma } = require("@prisma/client");

function toDecimal(value) {
  if (value === null || value === undefined || value === "") {
    return new Prisma.Decimal(0);
  }
  return new Prisma.Decimal(value);
}

function roundMoney(value) {
  return toDecimal(value).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
}

function addMoney(a, b) {
  return roundMoney(toDecimal(a).plus(toDecimal(b)));
}

function subMoney(a, b) {
  return roundMoney(toDecimal(a).minus(toDecimal(b)));
}

function mulMoney(a, b) {
  return roundMoney(toDecimal(a).times(toDecimal(b)));
}

function divMoney(a, b) {
  const divisor = toDecimal(b);
  if (divisor.isZero()) {
    throw new Error("Division by zero in financial calculation");
  }
  return toDecimal(a).dividedBy(divisor);
}

function minMoney(a, b) {
  const da = roundMoney(a);
  const db = roundMoney(b);
  return da.lessThanOrEqualTo(db) ? da : db;
}

function maxMoney(a, b) {
  const da = roundMoney(a);
  const db = roundMoney(b);
  return da.greaterThanOrEqualTo(db) ? da : db;
}

function isMoneyZero(value) {
  return roundMoney(value).isZero();
}

function isMoneyPositive(value) {
  return roundMoney(value).greaterThan(0);
}

function compareMoney(a, b) {
  const da = roundMoney(a);
  const db = roundMoney(b);
  if (da.lessThan(db)) return -1;
  if (da.greaterThan(db)) return 1;
  return 0;
}

function sumMoney(values) {
  return values.reduce((acc, val) => addMoney(acc, val), new Prisma.Decimal(0));
}

function formatINR(value, options) {
  const num = Number(roundMoney(value ?? 0).toString());
  const showDecimals = options?.showDecimals ?? num % 1 !== 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(num);
}

function decimalToNumber(value) {
  return Number(roundMoney(value ?? 0).toString());
}

module.exports = {
  toDecimal,
  roundMoney,
  addMoney,
  subMoney,
  mulMoney,
  divMoney,
  minMoney,
  maxMoney,
  isMoneyZero,
  isMoneyPositive,
  compareMoney,
  sumMoney,
  formatINR,
  decimalToNumber,
};
