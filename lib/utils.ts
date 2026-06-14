import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// 時間皆以「牆上時間」儲存於 UTC，顯示時固定用 UTC 時區避免被瀏覽器時區位移
export function fmt(date: string | Date) {
  return new Date(date).toLocaleString("zh-TW", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  });
}

export function fmtDate(date: string | Date) {
  return new Date(date).toLocaleDateString("zh-TW", { timeZone: "UTC" });
}
