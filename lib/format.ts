import type { Lang } from "@/lib/data";

const LOCALE_MAP: Record<Lang, string> = {
  vi: "vi-VN",
  en: "en-US",
  jp: "ja-JP",
};

/**
 * Deterministic UTC date formatter to avoid SSR/client hydration mismatches.
 */
export function formatDateStable(
  value: Date | string,
  lang: Lang = "en",
): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(LOCALE_MAP[lang] || "en-US", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "UTC",
  }).format(date);
}

export function formatDateTimeStable(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("vi-VN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(date);
}
