"use client";
import { useState } from "react";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Check, X } from "lucide-react";

interface Props {
  value: string; // "YYYY-MM-DDTHH:mm"
  onConfirm: (value: string) => void;
  placeholder?: string;
}

const WEEKDAYS = ["日", "一", "二", "三", "四", "五", "六"];
const pad = (n: number) => String(n).padStart(2, "0");

function parse(value: string): { date: Date | null; time: string } {
  if (!value) return { date: null, time: "09:00" };
  const d = new Date(value);
  if (isNaN(d.getTime())) return { date: null, time: "09:00" };
  return { date: d, time: `${pad(d.getHours())}:${pad(d.getMinutes())}` };
}

export function DateTimePicker({ value, onConfirm, placeholder = "選擇日期時間" }: Props) {
  const [open, setOpen] = useState(false);
  const init = parse(value);
  const [view, setView] = useState(() => init.date ?? new Date());
  const [selDate, setSelDate] = useState<Date | null>(init.date);
  const [time, setTime] = useState(init.time);

  function openPicker() {
    const p = parse(value);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    // 尚未選過日期時，預設選中今天（等待使用者按打勾確認）
    setSelDate(p.date ?? today);
    setTime(p.time);
    setView(p.date ?? today);
    setOpen(true);
  }

  function confirm() {
    if (!selDate) { setOpen(false); return; }
    const [h, m] = time.split(":").map(Number);
    const d = new Date(selDate);
    d.setHours(h || 0, m || 0, 0, 0);
    onConfirm(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`);
    setOpen(false);
  }

  const year = view.getFullYear();
  const month = view.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const sameDay = (d: Date | null, day: number) =>
    !!d && d.getFullYear() === year && d.getMonth() === month && d.getDate() === day;

  const display = value
    ? new Date(value).toLocaleString("zh-TW", { year: "numeric", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" })
    : "";

  return (
    <div>
      <button
        type="button"
        onClick={() => (open ? setOpen(false) : openPicker())}
        className="w-full flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-left"
      >
        <CalendarIcon className="w-4 h-4 text-gray-400 flex-shrink-0" />
        <span className={display ? "text-gray-900" : "text-gray-400"}>{display || placeholder}</span>
      </button>

      {open && (
        <div className="mt-2 rounded-xl border border-gray-200 bg-white shadow-lg p-3">
          {/* Month navigation */}
          <div className="flex items-center justify-between mb-2">
            <button type="button" onClick={() => setView(new Date(year, month - 1, 1))} className="p-1 text-gray-400 hover:text-gray-700">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-sm font-medium text-gray-700">{year} 年 {month + 1} 月</span>
            <button type="button" onClick={() => setView(new Date(year, month + 1, 1))} className="p-1 text-gray-400 hover:text-gray-700">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Weekday header */}
          <div className="grid grid-cols-7 gap-0.5 mb-1">
            {WEEKDAYS.map(w => <div key={w} className="text-center text-xs text-gray-400 py-1">{w}</div>)}
          </div>

          {/* Day grid */}
          <div className="grid grid-cols-7 gap-0.5">
            {cells.map((day, i) => day === null ? (
              <div key={i} />
            ) : (
              <button
                key={i}
                type="button"
                onClick={() => setSelDate(new Date(year, month, day))}
                className="aspect-square text-sm rounded-lg transition-colors"
                style={sameDay(selDate, day)
                  ? { backgroundColor: '#C0A163', color: '#fff' }
                  : {}}
                onMouseEnter={e => { if (!sameDay(selDate, day)) e.currentTarget.style.backgroundColor = '#FAF5EC'; }}
                onMouseLeave={e => { if (!sameDay(selDate, day)) e.currentTarget.style.backgroundColor = ''; }}
              >
                {day}
              </button>
            ))}
          </div>

          {/* Time + confirm */}
          <div className="flex items-center justify-between gap-2 mt-3 pt-3 border-t border-gray-100">
            <input
              type="time"
              value={time}
              onChange={e => setTime(e.target.value)}
              className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-9 h-9 flex items-center justify-center rounded-lg border border-gray-300 text-gray-500 hover:bg-gray-50"
                aria-label="取消"
              >
                <X className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={confirm}
                disabled={!selDate}
                className="w-9 h-9 flex items-center justify-center text-white rounded-lg disabled:opacity-50"
                style={{ backgroundColor: '#C0A163' }}
                aria-label="確定"
              >
                <Check className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
