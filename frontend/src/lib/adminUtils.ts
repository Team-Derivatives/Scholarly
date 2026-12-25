import { format, formatDistanceToNow, isValid, parseISO } from "date-fns";
import { useEffect, useState } from "react";

export function formatCurrency(
  value: number | string | undefined | null,
  options?: { decimals?: number; currency?: "USD" | "BDT" },
): string {
  const currency = options?.currency ?? "USD";
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return currency === "BDT" ? "৳0" : "$0";
  const decimals = options?.decimals ?? (num % 1 === 0 ? 0 : 2);
  if (currency === "BDT") {
    const formatted = new Intl.NumberFormat("en-US", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(Math.abs(num));
    return `${num < 0 ? "-" : ""}৳${formatted}`;
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(num);
}

export function formatShortOrderId(id: string, orderCode?: string): string {
  if (orderCode) return orderCode.startsWith("#") ? orderCode : `#${orderCode}`;
  return `#${id.slice(0, 8).toUpperCase()}`;
}

export function formatDateShort(dateString?: string | null): string {
  if (!dateString) return "—";
  const d = parseISO(dateString);
  if (!isValid(d)) return "—";
  return format(d, "MMM d, yyyy");
}

export function formatRelativeTime(dateString?: string | null): string {
  if (!dateString) return "—";
  const d = parseISO(dateString);
  if (!isValid(d)) return "—";
  return formatDistanceToNow(d, { addSuffix: true });
}

export function getInitials(name?: string | null): string {
  if (!name) return "U";
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((p) => !/^(dr|prof|mr|mrs|ms)\.?$/i.test(p));
  const source = parts.length > 0 ? parts : name.trim().split(/\s+/);
  if (source.length === 1) {
    return source[0].slice(0, 2).toUpperCase();
  }
  return `${source[0][0] ?? ""}${source[source.length - 1][0] ?? ""}`.toUpperCase();
}

export function getCourseMonogram(title?: string | null, slug?: string | null): string {
  if (slug) {
    const first = slug.split("-")[0] ?? "";
    if (first.length >= 2) return first.slice(0, 2).toUpperCase();
  }
  if (!title) return "CO";
  return getInitials(title);
}

export function parseUserAgent(ua?: string | null): {
  title: string;
  deviceType: "desktop" | "mobile";
} {
  if (!ua) {
    return { title: "Unknown browser / device", deviceType: "desktop" };
  }

  let browser = "Browser";
  const edgeMatch = ua.match(/Edg\/(\d+)/);
  const chromeMatch = ua.match(/Chrome\/(\d+)/);
  const firefoxMatch = ua.match(/Firefox\/(\d+)/);
  const safariMatch = ua.match(/Version\/(\d+).*Safari/);

  if (edgeMatch) browser = `Edge ${edgeMatch[1]}`;
  else if (chromeMatch) browser = `Chrome ${chromeMatch[1]}`;
  else if (firefoxMatch) browser = `Firefox ${firefoxMatch[1]}`;
  else if (safariMatch) browser = `Safari ${safariMatch[1]}`;
  else if (/Safari/i.test(ua)) browser = "Safari";

  let os = "Unknown OS";
  let deviceType: "desktop" | "mobile" = "desktop";

  if (/iPhone/i.test(ua)) {
    os = "iPhone";
    deviceType = "mobile";
  } else if (/iPad/i.test(ua)) {
    os = "iPad";
    deviceType = "mobile";
  } else if (/Android/i.test(ua)) {
    os = "Android";
    deviceType = "mobile";
  } else if (/Windows NT 10/i.test(ua)) {
    os = "Windows 10/11";
  } else if (/Windows/i.test(ua)) {
    os = "Windows";
  } else if (/Mac OS X/i.test(ua)) {
    os = "macOS";
  } else if (/Ubuntu/i.test(ua)) {
    os = "Ubuntu Linux";
  } else if (/Linux/i.test(ua)) {
    os = "Linux";
  }

  return {
    title: `${browser} on ${os}`,
    deviceType,
  };
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = String(value ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | null | undefined>>,
): void {
  const lines = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((row) => row.map(escapeCsvCell).join(",")),
  ];
  const blob = new Blob([lines.join("\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function useDebouncedValue<T>(value: T, delayMs = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
