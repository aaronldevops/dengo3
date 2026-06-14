import { Check } from "lucide-react";

// 顯示操作結果訊息：成功顯示綠底白字＋打勾的膠囊；失敗為紅底白字膠囊。
// success 未指定時，依訊息是否含「失敗」自動判斷。
export function StatusMessage({ message, success }: { message: string; success?: boolean }) {
  if (!message) return null;
  const ok = success ?? !message.includes("失敗");
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium text-white ${ok ? "" : "bg-red-600"}`}
      style={ok ? { backgroundColor: 'lab(72 -48.85 32.28)' } : undefined}
    >
      {ok && <Check className="w-4 h-4" />}
      {message}
    </span>
  );
}
