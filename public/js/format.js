export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function formatINR(value, { showDecimals } = {}) {
  const num = Number(value ?? 0);
  const safe = Number.isFinite(num) ? num : 0;
  const decimals = showDecimals ?? safe % 1 !== 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: decimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(safe);
}

export function formatDateIN(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(d);
}

export function formatDateTimeIN(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(d);
}

export function getStatusTone(status) {
  switch (status) {
    case "PAID":
    case "OCCUPIED":
    case "ACTIVE":
    case "COMPLETED":
    case "DELIVERED":
    case "SENT":
    case "RESOLVED":
    case "CLOSED":
    case "SUCCEEDED":
    case "HELD":
    case "REFUNDED":
    case "APPLIED":
      return "success";
    case "PARTIALLY_PAID":
    case "NOTICE_GIVEN":
    case "VACATING":
    case "MAINTENANCE":
    case "IN_PROGRESS":
    case "WAITING":
    case "EXPIRING_SOON":
    case "PENDING":
    case "SCHEDULED":
    case "PARTIALLY_REFUNDED":
      return "warning";
    case "OVERDUE":
    case "UNPAID":
    case "FAILED":
    case "REVERSED":
    case "EXPIRED":
    case "URGENT":
    case "HIGH":
    case "FORFEITED":
      return "danger";
    case "UPCOMING":
    case "OPEN":
    case "INFO":
      return "info";
    default:
      return "neutral";
  }
}

export function renderBadge(label, tone = "neutral") {
  return `<span class="badge badge-${escapeHtml(tone)}">${escapeHtml(label)}</span>`;
}

export function renderStatusBadge(status) {
  return renderBadge(
    String(status || "").replaceAll("_", " "),
    getStatusTone(status)
  );
}

export function initIcons() {
  if (window.lucide && typeof window.lucide.createIcons === "function") {
    window.lucide.createIcons();
  }
}

export function getQueryParam(key) {
  return new URLSearchParams(window.location.search).get(key);
}

export function todayISODate() {
  return new Date().toISOString().slice(0, 10);
}
