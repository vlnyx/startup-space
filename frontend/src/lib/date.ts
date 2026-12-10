export function formatLocalDate(utcIso?: string | null): string {
  if (!utcIso) return "Без дедлайну";
  return new Intl.DateTimeFormat(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(utcIso));
}

export function formatLocalDateTime(utcIso: string): string {
  return new Intl.DateTimeFormat(undefined, {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(utcIso));
}

export function toDateInputValue(utcIso?: string | null): string {
  if (!utcIso) return "";
  const date = new Date(utcIso);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function toUtcIsoFromDateInput(dateStr: string): string | null {
  if (!dateStr) return null;
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(year, month - 1, day, 12, 0, 0).toISOString();
}