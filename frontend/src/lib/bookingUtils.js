export const BOOKING_STATUSES = [
  "Requested",
  "Accepted",
  "On the way",
  "In Progress",
  "Completed",
  "Cancelled"
];

export const BOOKING_PROGRESS_STATUSES = BOOKING_STATUSES.filter(
  (status) => status !== "Cancelled"
);

export const ACTIVE_BOOKING_STATUSES = [
  "Requested",
  "Accepted",
  "On the way",
  "In Progress"
];

export function formatDateTime(value, language) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "—";

  return new Intl.DateTimeFormat(language === "ur" ? "ur-PK" : "en-PK", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(date);
}

export function formatPrice(value, language) {
  if (!Number.isFinite(Number(value))) return "—";

  return new Intl.NumberFormat(language === "ur" ? "ur-PK" : "en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0
  }).format(Number(value));
}

export function getDateTimeMin() {
  const date = new Date(Date.now() + 60_000);
  date.setSeconds(0, 0);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
}
