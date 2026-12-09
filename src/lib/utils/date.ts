import { TZDate } from "@date-fns/tz";
import {
  addDays,
  addMonths,
  differenceInCalendarDays,
  endOfMonth,
  format,
  getDaysInMonth,
  startOfDay,
  startOfMonth,
} from "date-fns";

export const APP_TIMEZONE = "Asia/Kolkata";

export function toIST(date: Date | string | number): TZDate {
  const d = typeof date === "string" || typeof date === "number" ? new Date(date) : date;
  return new TZDate(d, APP_TIMEZONE);
}

export function nowIST(): TZDate {
  return toIST(new Date());
}

export function formatDateIN(date: Date | string | null | undefined): string {
  if (!date) return "—";
  return format(toIST(date), "dd/MM/yyyy");
}

export function formatDateTimeIN(date: Date | string | null | undefined): string {
  if (!date) return "—";
  return format(toIST(date), "dd/MM/yyyy, hh:mm a");
}

export function formatMonthYearIN(date: Date | string): string {
  return format(toIST(date), "MMMM yyyy");
}

export function getBillingPeriodKey(
  date: Date | string,
  frequency: "MONTHLY" | "QUARTERLY" | "CUSTOM" = "MONTHLY"
): string {
  const d = toIST(date);
  const year = d.getFullYear();
  const month = d.getMonth() + 1;
  if (frequency === "QUARTERLY") {
    const q = Math.ceil(month / 3);
    return `${year}-Q${q}`;
  }
  return `${year}-${String(month).padStart(2, "0")}`;
}

/**
 * Computes the due date inside a billing month, clamping days like 29/30/31
 * to the actual last day of the month (handles Feb 28/29 leap years & 30-day months).
 */
export function computeDueDateForMonth(
  year: number,
  monthIndexZeroBased: number,
  rentDueDay: number
): Date {
  const monthStart = new TZDate(year, monthIndexZeroBased, 1, 0, 0, 0, 0, APP_TIMEZONE);
  const daysInMonth = getDaysInMonth(monthStart);
  const clampedDay = Math.max(1, Math.min(rentDueDay, daysInMonth));
  return new Date(new TZDate(year, monthIndexZeroBased, clampedDay, 23, 59, 59, 0, APP_TIMEZONE).getTime());
}

export function getMonthWindowIST(year: number, monthIndexZeroBased: number) {
  const start = startOfMonth(new TZDate(year, monthIndexZeroBased, 1, 0, 0, 0, 0, APP_TIMEZONE));
  const end = endOfMonth(start);
  return {
    start: new Date(start.getTime()),
    end: new Date(end.getTime()),
    daysInMonth: getDaysInMonth(start),
  };
}

export function startOfDayIST(date: Date | string): Date {
  return new Date(startOfDay(toIST(date)).getTime());
}

export function addDaysIST(date: Date | string, days: number): Date {
  return new Date(addDays(toIST(date), days).getTime());
}

export function addMonthsIST(date: Date | string, months: number): Date {
  return new Date(addMonths(toIST(date), months).getTime());
}

export function calendarDaysBetweenIST(earlier: Date | string, later: Date | string): number {
  return differenceInCalendarDays(toIST(later), toIST(earlier));
}
