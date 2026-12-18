const { TZDate } = require("@date-fns/tz");
const {
  addDays,
  addMonths,
  differenceInCalendarDays,
  endOfMonth,
  format,
  getDaysInMonth,
  startOfDay,
  startOfMonth,
} = require("date-fns");

const APP_TIMEZONE = "Asia/Kolkata";

function toIST(date) {
  const d =
    typeof date === "string" || typeof date === "number" ? new Date(date) : date;
  return new TZDate(d, APP_TIMEZONE);
}

function nowIST() {
  return toIST(new Date());
}

function formatDateIN(date) {
  if (!date) return "—";
  return format(toIST(date), "dd/MM/yyyy");
}

function formatDateTimeIN(date) {
  if (!date) return "—";
  return format(toIST(date), "dd/MM/yyyy, hh:mm a");
}

function formatMonthYearIN(date) {
  return format(toIST(date), "MMMM yyyy");
}

function getBillingPeriodKey(date, frequency = "MONTHLY") {
  const d = toIST(date);
  const year = d.getFullYear();
  const month = d.getMonth() + 1;
  if (frequency === "QUARTERLY") {
    const q = Math.ceil(month / 3);
    return `${year}-Q${q}`;
  }
  return `${year}-${String(month).padStart(2, "0")}`;
}

function computeDueDateForMonth(year, monthIndexZeroBased, rentDueDay) {
  const monthStart = new TZDate(
    year,
    monthIndexZeroBased,
    1,
    0,
    0,
    0,
    0,
    APP_TIMEZONE
  );
  const daysInMonth = getDaysInMonth(monthStart);
  const clampedDay = Math.max(1, Math.min(rentDueDay, daysInMonth));
  return new Date(
    new TZDate(
      year,
      monthIndexZeroBased,
      clampedDay,
      23,
      59,
      59,
      0,
      APP_TIMEZONE
    ).getTime()
  );
}

function getMonthWindowIST(year, monthIndexZeroBased) {
  const start = startOfMonth(
    new TZDate(year, monthIndexZeroBased, 1, 0, 0, 0, 0, APP_TIMEZONE)
  );
  const end = endOfMonth(start);
  return {
    start: new Date(start.getTime()),
    end: new Date(end.getTime()),
    daysInMonth: getDaysInMonth(start),
  };
}

function startOfDayIST(date) {
  return new Date(startOfDay(toIST(date)).getTime());
}

function addDaysIST(date, days) {
  return new Date(addDays(toIST(date), days).getTime());
}

function addMonthsIST(date, months) {
  return new Date(addMonths(toIST(date), months).getTime());
}

function calendarDaysBetweenIST(earlier, later) {
  return differenceInCalendarDays(toIST(later), toIST(earlier));
}

module.exports = {
  APP_TIMEZONE,
  toIST,
  nowIST,
  formatDateIN,
  formatDateTimeIN,
  formatMonthYearIN,
  getBillingPeriodKey,
  computeDueDateForMonth,
  getMonthWindowIST,
  startOfDayIST,
  addDaysIST,
  addMonthsIST,
  calendarDaysBetweenIST,
};
