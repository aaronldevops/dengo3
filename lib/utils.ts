import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// 時間皆以「牆上時間」儲存於 UTC。用 UTC 組件手動組字串，確保 SSR 與瀏覽器一致（避免在地化格式造成水合不符）
const p2 = (n: number) => String(n).padStart(2, "0");

export function fmt(date: string | Date) {
  const d = new Date(date);
  return `${d.getUTCFullYear()}/${p2(d.getUTCMonth() + 1)}/${p2(d.getUTCDate())} ${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}`;
}

export function fmtDate(date: string | Date) {
  const d = new Date(date);
  return `${d.getUTCFullYear()}/${p2(d.getUTCMonth() + 1)}/${p2(d.getUTCDate())}`;
}
