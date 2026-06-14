"use client";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface Props {
  value: Date;
  onChange: (d: Date) => void;
  children: React.ReactNode; // 觸發顯示的內容（日期文字）
}

const WEEKDAYS = ["日", "一", "二", "三", "四", "五", "六"];

export function DatePopover({ value, onChange, children }: Props) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => new Date(value));

  const year = view.getFullYear();
  const month = view.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  const sel = (day: number) =>
    value.getFullYear() === year && value.getMonth() === month && value.getDate() === day;

  function pick(day: number) {
    const d = new Date(year, month, day);
    d.setHours(0, 0, 0, 0);
    onChange(d);
    setOpen(false);
  }

  return (
    <div className="relative inline-block">
      <button
        type="button"
        onClick={() => { setView(new Date(value)); setOpen(o => !o); }}
        className="text-base font-bold text-gray-800 hover:text-gray-900 underline underline-offset-4"
      >
        {children}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute z-40 left-1/2 -translate-x-1/2 mt-2 w-64 rounded-xl border border-gray-200 bg-white shadow-lg p-3">
            <div className="flex items-center justify-between mb-2">
              <button type="button" onClick={() => setView(new Date(year, month - 1, 1))} className="p-1 text-gray-400 hover:text-gray-700">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-sm font-medium text-gray-700">{year} 年 {month + 1} 月</span>
              <button type="button" onClick={() => setView(new Date(year, month + 1, 1))} className="p-1 text-gray-400 hover:text-gray-700">
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-7 gap-0.5 mb-1">
              {WEEKDAYS.map(w => <div key={w} className="text-center text-[10px] text-gray-400 py-1">{w}</div>)}
            </div>
            <div className="grid grid-cols-7 gap-0.5">
              {cells.map((day, i) => day === null ? <div key={i} /> : (
                <button
                  key={i}
                  type="button"
                  onClick={() => pick(day)}
                  className="aspect-square text-sm rounded-lg transition-colors"
                  style={sel(day) ? { backgroundColor: "#C0A163", color: "#fff" } : {}}
                  onMouseEnter={e => { if (!sel(day)) e.currentTarget.style.backgroundColor = "#FAF5EC"; }}
                  onMouseLeave={e => { if (!sel(day)) e.currentTarget.style.backgroundColor = ""; }}
                >
                  {day}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
