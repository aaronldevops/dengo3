"use client";
import { useState } from "react";
import { useHorizontalDrag } from "@/components/ui/use-horizontal-drag";
import { useDayCount } from "@/components/ui/use-day-count";
import { addDays } from "@/lib/cal";

interface CalEvent {
  id: string;
  title: string;
  type: string;
  startAt: string;
  endAt: string;
  location: string | null;
  description?: string | null;
  audience?: string;
}

const truncate = (s: string, n = 30) => (s.length > n ? s.slice(0, n) + "…" : s);

const TYPE_COLOR: Record<string, string> = {
  General: "lab(61 0.12 -46.08)",
  Training: "#3b82f6",
  Meeting: "#f59e0b",
  Activity: "#10b981",
  Ceremony: "#ef4444",
};

const WEEKDAY_NAMES = ["週日", "週一", "週二", "週三", "週四", "週五", "週六"]; // 以 getDay() 索引
const HOUR_H = 52;
const START_HOUR = 8;
const END_HOUR = 22;
const pad = (n: number) => String(n).padStart(2, "0");

// 事件時間以「牆上時間」儲存（ISO 字串），直接從字串解析避免時區位移
const evtDateKey = (iso: string) => iso.slice(0, 10);
const evtMinutes = (iso: string) => Number(iso.slice(11, 13)) * 60 + Number(iso.slice(14, 16));
const localKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const evtHM = (iso: string) => `${iso.slice(11, 13)}:${iso.slice(14, 16)}`;

export function WeekCalendar({ events, weekStart, setWeekStart, onEventClick, qaCounts = {} }: { events: CalEvent[]; weekStart: Date; setWeekStart: (d: Date) => void; onEventClick?: (id: string) => void; qaCounts?: Record<string, number> }) {
  // 手機顯示 4 日，桌面顯示 7 日
  const daysCount = useDayCount();

  const days = Array.from({ length: daysCount }, (_, i) => addDays(weekStart, i));
  const gridCols = `44px repeat(${daysCount}, 1fr)`;

  const startHour = START_HOUR;
  const endHour = END_HOUR;
  const hours = Array.from({ length: endHour - startHour + 1 }, (_, i) => startHour + i);
  const totalH = (endHour - startHour) * HOUR_H + 16;

  // 滑鼠移到行程時，左側時間欄高亮對應時段
  const [hoverRange, setHoverRange] = useState<{ top: number; height: number } | null>(null);
  function hoverFrom(e: CalEvent) {
    const startMin = Math.max(evtMinutes(e.startAt) - startHour * 60, 0);
    const endMin = Math.min(evtMinutes(e.endAt) - startHour * 60, (endHour - startHour) * 60);
    setHoverRange({ top: (startMin / 60) * HOUR_H, height: Math.max((endMin - startMin) / 60 * HOUR_H, 4) });
  }

  function eventStyle(e: CalEvent) {
    const startMin = Math.max(evtMinutes(e.startAt) - startHour * 60, 0);
    const endMin = Math.min(evtMinutes(e.endAt) - startHour * 60, (endHour - startHour) * 60);
    const durMin = Math.max(endMin - startMin, 20);
    return {
      top: (startMin / 60) * HOUR_H,
      height: (durMin / 60) * HOUR_H - 2,
    };
  }

  const sameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  const today = new Date();

  const { style: dragStyle, ...dragHandlers } = useHorizontalDrag(() => setWeekStart(addDays(weekStart, -daysCount)), () => setWeekStart(addDays(weekStart, daysCount)));

  return (
    <div>
      <div className="overflow-x-auto pb-6">
        <div className="select-none" {...dragHandlers} style={{ minWidth: daysCount === 7 ? 560 : undefined, ...dragStyle }}>
          {/* Day header */}
          <div className="grid" style={{ gridTemplateColumns: gridCols }}>
            <div />
            {days.map((d, i) => (
              <div key={i} className="flex items-center justify-center gap-1 py-0.5 border-l border-gray-300" style={{ backgroundColor: d.getDay() === 6 ? "rgb(137 185 115)" : d.getDay() === 0 ? "rgb(215 136 136)" : "rgb(231 176 93)" }}>
                <span className="text-sm font-bold text-white">{WEEKDAY_NAMES[d.getDay()]}</span>
                <span
                  className="text-base font-bold inline-flex items-center justify-center w-6 h-6 rounded-full"
                  style={sameDay(d, today) ? { backgroundColor: "#fff", color: "#374151" } : { color: "#fff" }}
                >
                  {d.getDate()}
                </span>
              </div>
            ))}
          </div>

          {/* Time grid */}
          <div className="grid" style={{ gridTemplateColumns: gridCols }}>
            {/* Time gutter */}
            <div className="relative" style={{ height: totalH }}>
              {hoverRange && (
                <div
                  className="absolute left-0 right-0 rounded pointer-events-none transition-opacity"
                  style={{ top: hoverRange.top, height: hoverRange.height, backgroundColor: "rgb(241 202 144)", opacity: 0.6 }}
                />
              )}
              {hours.map(h => (
                <div key={h} className="absolute right-1 left-0 text-center text-sm font-bold text-gray-500 -translate-y-1/2" style={{ top: (h - startHour) * HOUR_H }}>
                  {h}
                </div>
              ))}
            </div>

            {/* Day columns */}
            {days.map((d, di) => {
              const dayEvents = events.filter(e => evtDateKey(e.startAt) === localKey(d));
              return (
                <div key={di} className="relative border-l border-gray-300" style={{ height: totalH, backgroundColor: d.getDate() % 2 === 1 ? "rgba(0,0,0,0.035)" : undefined }}>
                  {hours.map(h => (
                    <div key={h} className="absolute left-0 right-0 border-t border-dashed border-gray-300" style={{ top: (h - startHour) * HOUR_H }} />
                  ))}
                  {/* 12:00–13:00 午休：斜線填滿 */}
                  {12 >= startHour && 12 < endHour && (
                    <div
                      className="absolute left-0 right-0 pointer-events-none"
                      style={{
                        top: (12 - startHour) * HOUR_H,
                        height: HOUR_H,
                        backgroundImage: "repeating-linear-gradient(45deg, rgba(0,0,0,0.10) 0, rgba(0,0,0,0.10) 1px, transparent 1px, transparent 7px)",
                      }}
                    />
                  )}
                  {dayEvents.map(e => {
                    const personal = e.audience === "INDIVIDUAL";
                    const color = personal ? "#0f5f5a" : (TYPE_COLOR[e.type] || "#9ca3af");
                    const short = evtMinutes(e.endAt) - evtMinutes(e.startAt) < 120; // 不足兩小時
                    return (
                      <div
                        key={e.id}
                        onClick={() => onEventClick?.(e.id)}
                        onMouseEnter={() => hoverFrom(e)}
                        onMouseLeave={() => setHoverRange(null)}
                        className={`absolute rounded-md border border-gray-200 shadow-sm px-1.5 py-1 cursor-pointer hover:shadow-md hover:ring-2 hover:ring-gray-700 transition ${personal ? "left-1.5 right-0.5 z-20 hover:z-30" : "left-0.5 right-0.5 hover:z-10"}`}
                        style={{ ...eventStyle(e), minHeight: 40, borderLeft: `3px solid ${color}`, backgroundColor: personal ? "lab(93 -7.04 -1.98)" : "#fff" }}
                      >
                        <p className="text-[9px] leading-tight" style={{ color }}>
                          {personal ? "個人・" : ""}{evtHM(e.startAt)}–{evtHM(e.endAt)}
                        </p>
                        <p className="text-[11px] font-medium text-gray-800 leading-tight break-words">{short ? truncate(e.title, 6) : e.title}</p>
                        {e.location && <p className="text-[9px] text-gray-400 break-words">{e.location}</p>}
                        {e.description && <p className="text-[9px] text-gray-500 break-words mt-0.5">{short ? truncate(e.description, 10) : truncate(e.description)}</p>}
                        {qaCounts[e.title] > 0 && (
                          <span className="absolute bottom-0.5 right-0.5 inline-flex items-center gap-0.5 text-[8px] font-bold rounded-full px-1" style={{ backgroundColor: "#A8894E", color: "#fff" }}>
                            ?{qaCounts[e.title]}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
