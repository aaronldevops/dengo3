"use client";
import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { fmt } from "@/lib/utils";
import { MapPin, Clock, ChevronLeft, ChevronRight, Pencil, HelpCircle, ArrowLeft, Plus, Trash2 } from "lucide-react";
import { Select } from "@/components/ui/select";
import { StatusMessage } from "@/components/ui/status-message";
import { WeekCalendar } from "@/components/volunteer/week-calendar";
import { DayCalendar } from "@/components/volunteer/day-calendar";
import { DatePopover } from "@/components/ui/date-popover";
import { DateTimePicker } from "@/components/ui/datetime-picker";
import { Modal } from "@/components/ui/modal";
import { startOfWeek, addDays } from "@/lib/cal";
import { useDayCount } from "@/components/ui/use-day-count";

interface CalEvent {
  id: string;
  title: string;
  description: string | null;
  startAt: string;
  endAt: string;
  location: string | null;
  type: string;
  audience?: string;
  mission?: { id: string; name: string } | null;
}

interface QAItem {
  id: string;
  subject: string;
  question: string;
  answer: string | null;
  questionImageUrls?: string[];
  answerImageUrls?: string[];
  createdAt: string;
  answeredBy?: { name: string } | null;
}

const ANSWER_COLOR = "lab(40 2.33 -16.09)";

const typeVariant: Record<string, "default" | "info" | "warning" | "success" | "danger"> = {
  General: "default", Training: "info", Meeting: "warning", Activity: "success", Ceremony: "danger",
};
const typeLabel: Record<string, string> = {
  General: "一般", Training: "訓練", Meeting: "會議", Activity: "活動", Ceremony: "典禮",
};

export default function SchedulePage() {
  const [events, setEvents] = useState<CalEvent[]>([]);
  const [view, setView] = useState<"day" | "week" | "list">("week");
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  const [day, setDay] = useState(() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; });
  const [selected, setSelected] = useState<CalEvent | null>(null);
  const [servicePeriod, setServicePeriod] = useState<{ start: string; end: string } | null>(null);
  const [quickTab, setQuickTab] = useState<"recent" | "service" | null>(null);
  const [showPersonal, setShowPersonal] = useState(true);
  const [showEventModal, setShowEventModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null); // null = 新增
  const [editForm, setEditForm] = useState({ title: "", startAt: "", endAt: "", location: "", description: "", type: "General" });
  const [canEditCal, setCanEditCal] = useState(false); // 具「編輯行程」權限
  const [questionMode, setQuestionMode] = useState(false);
  const [qForm, setQForm] = useState({ subject: "", question: "" });
  const [qSubmitting, setQSubmitting] = useState(false);
  const [qMsg, setQMsg] = useState("");
  const [qaList, setQaList] = useState<QAItem[]>([]);
  const [defaultMissionId, setDefaultMissionId] = useState<string | null>(null);
  const [viewQa, setViewQa] = useState(false);   // 瀏覽此事件問答模式
  const [qaIdx, setQaIdx] = useState(0);
  const dayCount = useDayCount();
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  async function refreshQa() {
    const res = await fetch("/api/qa");
    if (!res.ok) return;
    setQaList(await res.json());
  }

  const qaCounts: Record<string, number> = {};
  for (const q of qaList) qaCounts[q.subject] = (qaCounts[q.subject] || 0) + 1;
  const eventQa = selected ? qaList.filter(q => q.subject === selected.title) : [];

  function openQuestion(e: CalEvent) {
    setQForm({ subject: e.title, question: "我對於這個行程有疑問" });
    setQMsg("");
    setQuestionMode(true);
  }

  function openViewQa() {
    setQaIdx(0);
    setViewQa(true);
  }

  async function submitQuestion(ev: React.FormEvent) {
    ev.preventDefault();
    if (!selected) return;
    setQSubmitting(true); setQMsg("");
    const res = await fetch("/api/qa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subject: qForm.subject, question: qForm.question, missionId: selected.mission?.id || defaultMissionId || null }),
    });
    setQSubmitting(false);
    if (res.ok) {
      await refreshQa();
      setQuestionMode(false); // 回到原行程詳情
    } else {
      setQMsg("送出失敗");
    }
  }

  function openEditEvent(e: CalEvent) {
    setEditForm({
      title: e.title,
      startAt: new Date(e.startAt).toISOString().slice(0, 16),
      endAt: new Date(e.endAt).toISOString().slice(0, 16),
      location: e.location || "",
      description: e.description || "",
      type: e.type || "General",
    });
    setEditingId(e.id);
    setSelected(null);
    setShowEventModal(true);
  }

  // 具編輯權限者：在日程表直接新增行程
  function openAddEvent() {
    const d = day.toISOString().slice(0, 10);
    setEditForm({ title: "", startAt: `${d}T09:00`, endAt: `${d}T10:00`, location: "", description: "", type: "General" });
    setEditingId(null);
    setSelected(null);
    setShowEventModal(true);
  }

  // 依點擊行程的行為：可編輯者直接進編輯，否則開啟詳情
  function onEventTap(e: CalEvent | undefined) {
    if (!e) return;
    if (canEditCal) { openEditEvent(e); return; }
    setSelected(e); setQuestionMode(false); setViewQa(false);
  }

  async function saveEvent(ev: React.FormEvent) {
    ev.preventDefault();
    const isNew = !editingId;
    const payload = canEditCal
      ? editForm
      : { title: editForm.title, startAt: editForm.startAt, endAt: editForm.endAt, location: editForm.location, description: editForm.description };
    const res = await fetch("/api/events", {
      method: isNew ? "POST" : "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(isNew ? payload : { id: editingId, ...payload }),
    });
    if (res.ok) {
      setShowEventModal(false);
      fetch("/api/events").then(r => r.json()).then(setEvents).catch(() => {});
    } else {
      alert("儲存失敗");
    }
  }

  async function deleteEvent() {
    if (!editingId) return;
    if (!confirm("確定刪除此行程？")) return;
    const res = await fetch("/api/events", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: editingId }),
    });
    if (res.ok) {
      setShowEventModal(false);
      fetch("/api/events").then(r => r.json()).then(setEvents).catch(() => {});
    } else {
      alert("刪除失敗");
    }
  }

  useEffect(() => {
    fetch("/api/events").then(r => r.json()).then(setEvents).catch(() => {});
    refreshQa();
    fetch("/api/me/access").then(r => r.ok ? r.json() : null).then(a => {
      if (a) setCanEditCal(a.isAdmin || a.permissions.includes("calendar_edit"));
    }).catch(() => {});
  }, []);

  // 取得志工服務期（報名航班的預計入境/出境日期，缺則用希望出發/返程日期）
  useEffect(() => {
    fetch("/api/profile").then(r => r.json()).then(data => {
      const flights = (data.flights || []) as { direction: string; scheduledAt: string }[];
      const regs = (data.missionRegistrations || []) as { preferredDeparture: string | null; preferredReturn: string | null; joinedAt?: string; mission?: { id: string } }[];
      // 最新報名活動（提問無所屬活動時的預設歸屬）
      const sortedRegs = [...regs].sort((a, b) => new Date(b.joinedAt || 0).getTime() - new Date(a.joinedAt || 0).getTime());
      setDefaultMissionId(sortedRegs.find(r => r.mission)?.mission?.id ?? null);
      const inbound = flights.filter(f => f.direction === "INBOUND").map(f => f.scheduledAt.slice(0, 10)).sort();
      const outbound = flights.filter(f => f.direction === "OUTBOUND").map(f => f.scheduledAt.slice(0, 10)).sort();
      const prefDep = regs.map(r => r.preferredDeparture).filter(Boolean).map(s => s!.slice(0, 10)).sort();
      const prefRet = regs.map(r => r.preferredReturn).filter(Boolean).map(s => s!.slice(0, 10)).sort();
      const start = inbound[0] || prefDep[0];
      const end = outbound[outbound.length - 1] || prefRet[prefRet.length - 1];
      if (start) {
        setServicePeriod({ start, end: end || start });
        // 預設顯示服務期：服務期第一天放第一欄（若非從首頁帶 date 進來）
        if (!new URLSearchParams(window.location.search).get("date")) {
          const dt = new Date(start + "T00:00:00");
          setWeekStart(dt); setDay(dt); setQuickTab("service");
        }
      }
    }).catch(() => {});
  }, []);

  // 從首頁近期活動點進來：?date=YYYY-MM-DD 跳到該週/該日；?event= 開啟詳情
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const d = p.get("date");
    if (d) {
      const dt = new Date(d + "T00:00:00");
      if (!isNaN(dt.getTime())) { setWeekStart(startOfWeek(dt)); setDay(dt); }
    }
  }, []);

  function goRecent() {
    const now = Date.now();
    let target = new Date(); target.setHours(0, 0, 0, 0);
    if (events.length) {
      const nearest = events.reduce((best, e) =>
        Math.abs(new Date(e.startAt).getTime() - now) < Math.abs(new Date(best.startAt).getTime() - now) ? e : best);
      target = new Date(nearest.startAt.slice(0, 10) + "T00:00:00");
    }
    // 行程第一天移到第一欄
    setWeekStart(target);
    setDay(target);
    setQuickTab("recent");
  }

  function goService() {
    if (!servicePeriod) return;
    const dt = new Date(servicePeriod.start + "T00:00:00");
    // 服務期第一天移到第一欄
    setWeekStart(dt);
    setDay(dt);
    setQuickTab("service");
  }

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const evId = p.get("event");
    if (evId && events.length) {
      const found = events.find(e => e.id === evId);
      if (found) setSelected(found);
    }
  }, [events]);

  const weekEnd = addDays(weekStart, dayCount - 1);

  // 個人關閉時隱藏個人行程
  const visibleCalEvents = showPersonal ? events : events.filter(e => e.audience !== "INDIVIDUAL");

  const grouped = events.reduce<Record<string, CalEvent[]>>((acc, e) => {
    const day = new Date(e.startAt).toLocaleDateString("zh-TW", { year: "numeric", month: "long", day: "numeric", weekday: "long" });
    if (!acc[day]) acc[day] = [];
    acc[day].push(e);
    return acc;
  }, {});

  // 行事曆以「今天」為初始狀態，伺服器(UTC)與瀏覽器(本地)時間可能不同 → 掛載後才渲染，避免水合不符
  if (!mounted) return <div className="py-4 pl-2 pr-4 sm:py-6 sm:pl-3 sm:pr-6 max-w-6xl min-h-[400px]" />;

  return (
    <div className="py-4 pl-2 pr-4 sm:py-6 sm:pl-3 sm:pr-6 max-w-6xl">
      <div className="flex flex-wrap items-center gap-2 mb-6">
        {view === "week" && (
          <div className="flex items-center gap-2">
            <button onClick={() => { setWeekStart(addDays(weekStart, -dayCount)); setQuickTab(null); }} className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <DatePopover value={weekStart} onChange={d => { const x = new Date(d); x.setHours(0, 0, 0, 0); setWeekStart(x); setQuickTab(null); }}>
              {weekStart.getMonth() + 1}月{weekStart.getDate()}日 – {weekEnd.getMonth() + 1}月{weekEnd.getDate()}日
            </DatePopover>
            <button onClick={() => { setWeekStart(addDays(weekStart, dayCount)); setQuickTab(null); }} className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50">
              <ChevronRight className="w-4 h-4" />
            </button>
            <button onClick={() => { setWeekStart(startOfWeek(new Date())); setQuickTab(null); }} className="text-xs px-2.5 py-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50">
              本週
            </button>
          </div>
        )}
        {view === "day" && (
          <div className="flex items-center gap-2">
            <button onClick={() => setDay(addDays(day, -1))} className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <DatePopover value={day} onChange={setDay}>
              {day.toLocaleDateString("zh-TW", { year: "numeric", month: "long", day: "numeric", weekday: "long" })}
            </DatePopover>
            <button onClick={() => setDay(addDays(day, 1))} className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50">
              <ChevronRight className="w-4 h-4" />
            </button>
            <button onClick={() => { const d = new Date(); d.setHours(0, 0, 0, 0); setDay(d); }} className="text-xs px-2.5 py-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50">
              今天
            </button>
          </div>
        )}
        {/* 近期 / 大會 快速切換（樣式同「本週」） */}
        <button
          onClick={goRecent}
          className="text-xs px-2.5 py-1.5 rounded-lg border hover:bg-gray-50"
          style={quickTab === "recent"
            ? { borderColor: "#C0A163", color: "#fff", backgroundColor: "#C0A163" }
            : { borderColor: "#e5e7eb", color: "#6b7280" }}
        >
          近期
        </button>
        <button
          onClick={() => setShowPersonal(v => !v)}
          className="text-xs px-2.5 py-1.5 rounded-lg border hover:bg-gray-50"
          style={showPersonal
            ? { borderColor: "#0f5f5a", color: "#0f5f5a", backgroundColor: "lab(93 -7.04 -1.98)" }
            : { borderColor: "#e5e7eb", color: "#6b7280" }}
          title="顯示/隱藏個人行程"
        >
          個人
        </button>
        <button
          onClick={goService}
          disabled={!servicePeriod}
          className="text-xs px-2.5 py-1.5 rounded-lg border hover:bg-gray-50 disabled:opacity-40"
          style={quickTab === "service"
            ? { borderColor: "#C0A163", color: "#fff", backgroundColor: "#C0A163" }
            : { borderColor: "#e5e7eb", color: "#6b7280" }}
          title={servicePeriod ? `服務期 ${servicePeriod.start} ~ ${servicePeriod.end}` : "尚未填寫航班/日期"}
        >
          大會
        </button>
        {canEditCal && (
          <Button onClick={openAddEvent} className="ml-auto"><Plus className="w-4 h-4" /> 新增行程</Button>
        )}
        <div className={`flex gap-1 bg-gray-100 rounded-lg p-1 ${canEditCal ? "" : "ml-auto"}`}>
          {[{ k: "day" as const, l: "日" }, { k: "week" as const, l: dayCount === 7 ? "週" : "四日" }, { k: "list" as const, l: "清單" }].map(t => (
            <button
              key={t.k}
              onClick={() => setView(t.k)}
              className="px-3 py-1.5 rounded-md text-sm font-medium transition-colors"
              style={view === t.k ? { backgroundColor: "#fff", color: "#A8894E" } : { color: "#6b7280" }}
            >
              {t.l}
            </button>
          ))}
        </div>
      </div>

      {events.length === 0 ? (
        <div className="text-center py-16 text-gray-400">尚無活動安排</div>
      ) : view === "day" ? (
        <DayCalendar events={visibleCalEvents} day={day} setDay={setDay} qaCounts={qaCounts} onEventClick={id => onEventTap(events.find(e => e.id === id))} />
      ) : view === "week" ? (
        <WeekCalendar events={visibleCalEvents} weekStart={weekStart} setWeekStart={setWeekStart} qaCounts={qaCounts} onEventClick={id => onEventTap(events.find(e => e.id === id))} />
      ) : (
        <div className="space-y-8">
          {Object.entries(grouped).map(([dayLabel, dayEvents]) => (
            <div key={dayLabel}>
              <div className="flex items-center gap-3 mb-4">
                <div className="h-px flex-1 bg-gray-200" />
                <span className="text-sm font-medium text-gray-500 px-3">{dayLabel}</span>
                <div className="h-px flex-1 bg-gray-200" />
              </div>
              <div className="space-y-3">
                {dayEvents.map(e => (
                  <Card key={e.id} className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => onEventTap(e)}>
                    <CardContent className="py-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge variant={typeVariant[e.type] || "default"} style={e.type === "General" ? { backgroundColor: "lab(61 0.12 -46.08)", color: "#fff" } : undefined}>{typeLabel[e.type] || e.type}</Badge>
                            <h3 className="text-sm font-semibold text-gray-900">{e.title}</h3>
                          </div>
                          {e.description && <p className="text-sm text-gray-500 mt-1 whitespace-pre-wrap">{e.description}</p>}
                          <div className="flex items-center gap-4 mt-2 text-xs text-gray-400">
                            <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{fmt(e.startAt)} – {fmt(e.endAt)}</span>
                            {e.location && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{e.location}</span>}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 活動詳情浮窗 */}
      {selected && (
        <Modal open onClose={() => { setSelected(null); setQuestionMode(false); setViewQa(false); }} title={questionMode ? "提出問題" : viewQa ? "此行程的提問" : selected.title}>
          {questionMode ? (
            <form onSubmit={submitQuestion} className="space-y-3">
              <button type="button" onClick={() => setQuestionMode(false)} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700">
                <ArrowLeft className="w-4 h-4" /> 上一頁
              </button>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">主題</label>
                <Input value={qForm.subject} onChange={e => setQForm(p => ({ ...p, subject: e.target.value }))} required />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">問題內容</label>
                <Textarea rows={4} value={qForm.question} onChange={e => setQForm(p => ({ ...p, question: e.target.value }))} required />
              </div>
              <div className="flex items-center gap-3">
                <Button type="submit" disabled={qSubmitting || !qForm.question.trim()}>{qSubmitting ? "送出中..." : "送出"}</Button>
                <StatusMessage message={qMsg} />
              </div>
            </form>
          ) : viewQa ? (
            <div className="space-y-3 text-sm">
              <button type="button" onClick={() => setViewQa(false)} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700">
                <ArrowLeft className="w-4 h-4" /> 上一頁
              </button>
              {eventQa.length === 0 ? (
                <p className="text-center text-gray-400 py-6">此行程尚無提問</p>
              ) : (() => {
                const qa = eventQa[Math.min(qaIdx, eventQa.length - 1)];
                return (
                  <>
                    <div className="border border-gray-100 rounded-lg p-3">
                      <p className="font-medium text-gray-900">Q：{qa.question}</p>
                      {qa.answer ? (
                        <p className="mt-2 pl-3 border-l-2" style={{ borderColor: ANSWER_COLOR, color: ANSWER_COLOR }}>A：{qa.answer}{qa.answeredBy ? ` — ${qa.answeredBy.name}` : ""}</p>
                      ) : (
                        <p className="mt-2 text-gray-400">尚未回覆</p>
                      )}
                      <p className="text-xs text-gray-400 mt-2">{new Date(qa.createdAt).toLocaleDateString("zh-TW")}</p>
                    </div>
                    {eventQa.length > 1 && (
                      <div className="flex justify-center gap-2 pt-1">
                        {eventQa.map((_, i) => (
                          <button key={i} type="button" onClick={() => setQaIdx(i)}
                            className="w-2.5 h-2.5 rounded-full transition-colors"
                            style={{ backgroundColor: i === Math.min(qaIdx, eventQa.length - 1) ? "#A8894E" : "#d1d5db" }} />
                        ))}
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          ) : (
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <Badge variant={typeVariant[selected.type] || "default"} style={selected.type === "General" ? { backgroundColor: "lab(61 0.12 -46.08)", color: "#fff" } : undefined}>{typeLabel[selected.type] || selected.type}</Badge>
                <div className="flex items-center gap-3">
                  <span className="flex items-center text-sm" style={{ color: "#A8894E" }}>
                    <button onClick={() => openQuestion(selected)} title="對此行程提出問題" className="flex items-center gap-1 hover:underline">
                      <HelpCircle className="w-4 h-4" /> 提問
                    </button>
                    {qaCounts[selected.title] ? (
                      <button onClick={openViewQa} title="查看此行程的提問與回覆" className="ml-1 font-bold hover:underline">（{qaCounts[selected.title]}）</button>
                    ) : null}
                  </span>
                  {selected.audience === "INDIVIDUAL" && (
                    <button onClick={() => openEditEvent(selected)} className="flex items-center gap-1 text-sm" style={{ color: "#A8894E" }}>
                      <Pencil className="w-4 h-4" /> 編輯
                    </button>
                  )}
                </div>
              </div>
              <p className="flex items-center gap-2 text-gray-700"><Clock className="w-4 h-4 text-gray-400" />{fmt(selected.startAt)} – {fmt(selected.endAt)}</p>
              {selected.location && <p className="flex items-center gap-2 text-gray-700"><MapPin className="w-4 h-4 text-gray-400" />{selected.location}</p>}
              {selected.description && <p className="text-gray-600 whitespace-pre-wrap pt-1">{selected.description}</p>}
            </div>
          )}
        </Modal>
      )}

      {/* 行程新增/編輯（具編輯權限者，或編輯自己的個人行程） */}
      {showEventModal && (
        <Modal open onClose={() => setShowEventModal(false)} title={editingId ? (canEditCal ? "編輯行程" : "編輯個人行程") : "新增行程"}>
          <form onSubmit={saveEvent} className="space-y-3">
            <Input placeholder="行程名稱" value={editForm.title} onChange={e => setEditForm(p => ({ ...p, title: e.target.value }))} required />
            {canEditCal && (
              <Select value={editForm.type} onChange={e => setEditForm(p => ({ ...p, type: e.target.value }))}>
                {Object.entries(typeLabel).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </Select>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <DateTimePicker value={editForm.startAt} placeholder="開始時間" onConfirm={startAt => setEditForm(p => ({ ...p, startAt }))} />
              <DateTimePicker value={editForm.endAt} placeholder="結束時間" onConfirm={endAt => setEditForm(p => ({ ...p, endAt }))} />
            </div>
            <Input placeholder="地點" value={editForm.location} onChange={e => setEditForm(p => ({ ...p, location: e.target.value }))} />
            <Textarea rows={3} placeholder="說明" value={editForm.description} onChange={e => setEditForm(p => ({ ...p, description: e.target.value }))} />
            <div className="flex items-center gap-3">
              {canEditCal && editingId && (
                <Button type="button" variant="outline" onClick={deleteEvent} className="text-red-600 border-red-200 hover:bg-red-50">
                  <Trash2 className="w-4 h-4" /> 刪除
                </Button>
              )}
              <div className="flex gap-3 justify-end ml-auto">
                <Button type="button" variant="outline" onClick={() => setShowEventModal(false)}>取消</Button>
                <Button type="submit">儲存</Button>
              </div>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
