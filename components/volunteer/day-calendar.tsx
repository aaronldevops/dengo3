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

const HOUR_H = 48;
const START_HOUR = 8;
const END_HOUR = 20;
const pad = (n: number) => String(n).padStart(2, "0");

// 事件時間以「牆上時間」儲存（ISO 字串），直接從字串解析避免時區位移
const evtDateKey = (iso: string) => iso.slice(0, 10);
const evtMinutes = (iso: string) => Number(iso.slice(11, 13)) * 60 + Number(iso.slice(14, 16));
const localKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const evtHM = (iso: string) => `${iso.slice(11, 13)}:${iso.slice(14, 16)}`;

export function DayCalendar({ events, day, setDay, onEventClick }: { events: CalEvent[]; day: Date; setDay: (d: Date) => void; onEventClick?: (id: string) => void }) {
  const dayEvents = events
    .filter(e => evtDateKey(e.startAt) === localKey(day))
    .sort((a, b) => evtMinutes(a.startAt) - evtMinutes(b.startAt));

  const startHour = START_HOUR;
  const endHour = END_HOUR;
  const hours = Array.from({ length: endHour - startHour + 1 }, (_, i) => startHour + i);
  const totalH = (endHour - startHour) * HOUR_H + 16;

  const drag = useHorizontalDrag(() => setDay(addDays(day, -1)), () => setDay(addDays(day, 1)));

  return (
    <div>
      {dayEvents.length === 0 ? (
        <div {...drag} className="text-center py-16 text-gray-400 select-none">這天沒有活動<br /><span className="text-xs">（左右拖曳可換日）</span></div>
      ) : (
        <div {...drag} className="grid select-none pb-6" style={{ ...drag.style, gridTemplateColumns: "52px 1fr" }}>
          <div className="relative" style={{ height: totalH, backgroundColor: "rgb(241 202 144)" }}>
            {hours.map(h => (
              <div key={h} className="absolute right-1 left-0 text-center text-base font-bold text-white -translate-y-1/2" style={{ top: (h - startHour) * HOUR_H }}>
                {pad(h)}:00
              </div>
            ))}
          </div>
          <div className="relative border-l border-gray-300" style={{ height: totalH, backgroundColor: day.getDate() % 2 === 1 ? "rgb(250 248 245)" : undefined }}>
            {hours.map(h => (
              <div key={h} className="absolute left-0 right-0 border-t border-dashed border-gray-300" style={{ top: (h - startHour) * HOUR_H }} />
            ))}
            {dayEvents.map(e => {
              const personal = e.audience === "INDIVIDUAL";
              const color = personal ? "#0f5f5a" : (TYPE_COLOR[e.type] || "#9ca3af");
              const startMin = Math.max(evtMinutes(e.startAt) - startHour * 60, 0);
              const endMin = Math.min(evtMinutes(e.endAt) - startHour * 60, (endHour - startHour) * 60);
              const durMin = Math.max(endMin - startMin, 20);
              return (
                <div
                  key={e.id}
                  onClick={() => onEventClick?.(e.id)}
                  className={`absolute rounded-lg border border-gray-200 shadow-sm px-3 py-1.5 cursor-pointer hover:shadow-md hover:ring-2 hover:ring-gray-700 transition ${personal ? "left-4 right-2 z-20 hover:z-30" : "left-2 right-2 hover:z-10"}`}
                  style={{ top: (startMin / 60) * HOUR_H, minHeight: (durMin / 60) * HOUR_H - 3, borderLeft: `4px solid ${color}`, backgroundColor: personal ? "lab(93 -7.04 -1.98)" : "#fff" }}
                >
                  <p className="text-xs" style={{ color }}>
                    {personal ? "個人・" : ""}{evtHM(e.startAt)}–{evtHM(e.endAt)}
                  </p>
                  <p className="text-sm font-medium text-gray-800 leading-tight break-words">{e.title}</p>
                  {e.location && <p className="text-xs text-gray-400 break-words">{e.location}</p>}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
