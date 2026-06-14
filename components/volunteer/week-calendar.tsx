"use client";
import { useHorizontalDrag } from "@/components/ui/use-horizontal-drag";
import { addDays } from "@/lib/cal";

interface CalEvent {
  id: string;
  title: string;
  type: string;
  startAt: string;
  endAt: string;
  location: string | null;
  audience?: string;
}

const TYPE_COLOR: Record<string, string> = {
  General: "lab(61 0.12 -46.08)",
  Training: "#3b82f6",
  Meeting: "#f59e0b",
  Activity: "#10b981",
  Ceremony: "#ef4444",
};

const WEEKDAY_NAMES = ["週日", "週一", "週二", "週三", "週四", "週五", "週六"]; // 以 getDay() 索引
const HOUR_H = 40;
const START_HOUR = 8;
const END_HOUR = 20;
const pad = (n: number) => String(n).padStart(2, "0");

// 事件時間以「牆上時間」儲存（ISO 字串），直接從字串解析避免時區位移
const evtDateKey = (iso: string) => iso.slice(0, 10);
const evtMinutes = (iso: string) => Number(iso.slice(11, 13)) * 60 + Number(iso.slice(14, 16));
const localKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const evtHM = (iso: string) => `${iso.slice(11, 13)}:${iso.slice(14, 16)}`;

export function WeekCalendar({ events, weekStart, setWeekStart, onEventClick }: { events: CalEvent[]; weekStart: Date; setWeekStart: (d: Date) => void; onEventClick?: (id: string) => void }) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const startHour = START_HOUR;
  const endHour = END_HOUR;
  const hours = Array.from({ length: endHour - startHour + 1 }, (_, i) => startHour + i);
  const totalH = (endHour - startHour) * HOUR_H + 16;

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

  const drag = useHorizontalDrag(() => setWeekStart(addDays(weekStart, -7)), () => setWeekStart(addDays(weekStart, 7)));

  return (
    <div>
      <div className="overflow-x-auto pb-6">
        <div className="min-w-[560px] select-none" {...drag}>
          {/* Day header */}
          <div className="grid" style={{ gridTemplateColumns: "44px repeat(7, 1fr)" }}>
            <div style={{ backgroundColor: "rgb(241 202 144)" }} />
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
          <div className="grid" style={{ gridTemplateColumns: "44px repeat(7, 1fr)" }}>
            {/* Time gutter */}
            <div className="relative" style={{ height: totalH, backgroundColor: "rgb(241 202 144)" }}>
              {hours.map(h => (
                <div key={h} className="absolute right-1 left-0 text-center text-sm font-bold text-white -translate-y-1/2" style={{ top: (h - startHour) * HOUR_H }}>
                  {pad(h)}:00
                </div>
              ))}
            </div>

            {/* Day columns */}
            {days.map((d, di) => {
              const dayEvents = events.filter(e => evtDateKey(e.startAt) === localKey(d));
              return (
                <div key={di} className="relative border-l border-gray-300" style={{ height: totalH, backgroundColor: d.getDate() % 2 === 1 ? "rgb(250 248 245)" : undefined }}>
                  {hours.map(h => (
                    <div key={h} className="absolute left-0 right-0 border-t border-dashed border-gray-300" style={{ top: (h - startHour) * HOUR_H }} />
                  ))}
                  {dayEvents.map(e => {
                    const personal = e.audience === "INDIVIDUAL";
                    const color = personal ? "#0f5f5a" : (TYPE_COLOR[e.type] || "#9ca3af");
                    return (
                      <div
                        key={e.id}
                        onClick={() => onEventClick?.(e.id)}
                        className={`absolute rounded-md border border-gray-200 shadow-sm px-1.5 py-1 cursor-pointer hover:shadow-md hover:ring-2 hover:ring-gray-700 transition ${personal ? "left-1.5 right-0.5 z-20 hover:z-30" : "left-0.5 right-0.5 hover:z-10"}`}
                        style={{ ...eventStyle(e), minHeight: 40, borderLeft: `3px solid ${color}`, backgroundColor: personal ? "lab(93 -7.04 -1.98)" : "#fff" }}
                      >
                        <p className="text-[9px] leading-tight" style={{ color }}>
                          {personal ? "個人・" : ""}{evtHM(e.startAt)}–{evtHM(e.endAt)}
                        </p>
                        <p className="text-[11px] font-medium text-gray-800 leading-tight break-words">{e.title}</p>
                        {e.location && <p className="text-[9px] text-gray-400 break-words">{e.location}</p>}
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
