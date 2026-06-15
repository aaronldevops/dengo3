"use client";
import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Modal } from "@/components/ui/modal";
import { Badge } from "@/components/ui/badge";
import { Plus, Pencil, Copy, Trash2, Calendar, MapPin, X, ChevronLeft, ChevronRight } from "lucide-react";
import { fmt } from "@/lib/utils";
import { DateTimePicker } from "@/components/ui/datetime-picker";
import { DatePopover } from "@/components/ui/date-popover";
import { WeekCalendar } from "@/components/volunteer/week-calendar";
import { DayCalendar } from "@/components/volunteer/day-calendar";
import { useDayCount } from "@/components/ui/use-day-count";
import { startOfWeek, addDays } from "@/lib/cal";

interface Recipient { id: string; label: string }
interface SearchResult { id: string; name: string; englishNickname: string | null; profession: string }

const choiceStyle = (checked: boolean) => checked
  ? { borderColor: '#C0A163', backgroundColor: '#FAF5EC', color: '#A8894E' }
  : { borderColor: '#e5e7eb', color: '#374151' };

interface Event {
  id: string;
  title: string;
  description: string | null;
  startAt: string;
  endAt: string;
  location: string | null;
  type: string;
  isPublic: boolean;
  audience: string;
  recipientIds: string[];
  recipients?: string[];
  mission: { id: string; name: string } | null;
}

interface Mission { id: string; name: string; createdAt: string }

const EVENT_TYPES = ["General", "Training", "Meeting", "Activity", "Ceremony"];
const typeVariant: Record<string, "default" | "info" | "warning" | "success" | "danger"> = {
  General: "default", Training: "info", Meeting: "warning", Activity: "success", Ceremony: "danger",
};
const typeLabel: Record<string, string> = {
  General: "一般", Training: "訓練", Meeting: "會議", Activity: "活動", Ceremony: "典禮",
};

function emptyForm() {
  return { title: "", description: "", startAt: "", endAt: "", location: "", type: "General", isPublic: true, missionId: "", allDay: false, audience: "ALL" };
}

const dateOf = (s: string) => s.slice(0, 10);
const isAllDay = (startAt: string, endAt: string) =>
  !!startAt && !!endAt && dateOf(startAt) === dateOf(endAt) && startAt.slice(11, 16) === "08:00" && endAt.slice(11, 16) === "20:00";

function addHoursLocal(value: string, hours: number): string {
  if (!value) return "";
  const d = new Date(value);
  if (isNaN(d.getTime())) return "";
  d.setHours(d.getHours() + hours);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function durationText(startAt: string, endAt: string): string | null {
  if (!startAt || !endAt) return null;
  const ms = new Date(endAt).getTime() - new Date(startAt).getTime();
  if (isNaN(ms) || ms <= 0) return null;
  const hours = Math.round((ms / 3600000) * 10) / 10;
  return `共計 ${hours} 小時`;
}

// 依開始/結束時間自動在說明開頭填入「共計 X 小時」，保留使用者其餘文字
function applyDuration<T extends { startAt: string; endAt: string; description: string }>(form: T): T {
  const dt = durationText(form.startAt, form.endAt);
  const base = form.description.replace(/^共計 [\d.]+ 小時\n?/, "");
  const description = dt ? (base ? `${dt}\n${base}` : dt) : base;
  return { ...form, description };
}

export default function CalendarPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [missions, setMissions] = useState<Mission[]>([]);
  const [selectedMission, setSelectedMission] = useState("ALL");
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Event | null>(null);
  const [form, setForm] = useState(emptyForm());
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [recipientQ, setRecipientQ] = useState("");
  const [suggestions, setSuggestions] = useState<SearchResult[]>([]);
  const [calView, setCalView] = useState<"list" | "day" | "week">("list");
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  const [calDay, setCalDay] = useState(() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; });
  const dayCount = useDayCount();
  const weekEnd = addDays(weekStart, dayCount - 1);

  useEffect(() => {
    if (form.audience !== "INDIVIDUAL" || !recipientQ.trim()) { setSuggestions([]); return; }
    const t = setTimeout(async () => {
      const res = await fetch(`/api/volunteers/search?q=${encodeURIComponent(recipientQ.trim())}`);
      if (res.ok) setSuggestions(await res.json());
    }, 250);
    return () => clearTimeout(t);
  }, [recipientQ, form.audience]);

  function addRecipient(s: SearchResult) {
    const label = s.englishNickname ? `${s.englishNickname}(${s.name})` : s.name;
    setRecipients(rs => rs.some(r => r.id === s.id) ? rs : [...rs, { id: s.id, label }]);
    setRecipientQ(""); setSuggestions([]);
  }
  function removeRecipient(id: string) {
    setRecipients(rs => rs.filter(r => r.id !== id));
  }

  const load = useCallback(async () => {
    const [res, mres] = await Promise.all([fetch("/api/events"), fetch("/api/missions")]);
    if (res.ok) setEvents(await res.json());
    if (mres.ok) {
      const ms: Mission[] = await mres.json();
      setMissions(ms);
      setSelectedMission(prev => {
        if (prev !== "ALL") return prev;
        const newest = [...ms].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
        return newest?.id ?? "ALL";
      });
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  function openAdd() {
    setEditing(null);
    setForm({ ...emptyForm(), missionId: selectedMission === "ALL" ? "" : selectedMission });
    setRecipients([]); setRecipientQ(""); setSuggestions([]);
    setShowModal(true);
  }
  function openEdit(e: Event) {
    setEditing(e);
    const startAt = new Date(e.startAt).toISOString().slice(0, 16);
    const endAt = new Date(e.endAt).toISOString().slice(0, 16);
    setForm({ title: e.title, description: e.description || "", startAt, endAt, location: e.location || "", type: e.type, isPublic: e.isPublic, missionId: e.mission?.id ?? "", allDay: isAllDay(startAt, endAt), audience: e.audience || "ALL" });
    setRecipients((e.recipientIds || []).map((id, i) => ({ id, label: e.recipients?.[i] || id })));
    setRecipientQ(""); setSuggestions([]);
    setShowModal(true);
  }

  async function save(ev: React.FormEvent) {
    ev.preventDefault();
    if (form.audience === "INDIVIDUAL" && recipients.length === 0) { alert("請選擇至少一位指派志工"); return; }
    const { allDay: _allDay, ...rest } = form; // allDay 僅供 UI，不送後端
    void _allDay;
    const payload = { ...rest, recipientIds: recipients.map(r => r.id) };
    if (editing) {
      await fetch("/api/events", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: editing.id, ...payload }) });
    } else {
      await fetch("/api/events", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    }
    setShowModal(false);
    load();
  }

  async function duplicate(e: Event) {
    const startAt = addHoursLocal(new Date(e.startAt).toISOString().slice(0, 16), 2);
    const endAt = addHoursLocal(new Date(e.endAt).toISOString().slice(0, 16), 2);
    await fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: e.title,
        description: e.description || "",
        startAt,
        endAt,
        location: e.location || "",
        type: e.type,
        isPublic: e.isPublic,
        missionId: e.mission?.id ?? "",
      }),
    });
    load();
  }

  async function del(id: string) {
    if (!confirm("確定要刪除此行程？")) return;
    await fetch("/api/events", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    load();
  }

  // 選某活動時，顯示該活動 + 「全部」(missionId=null) 的行程；選全部活動則顯示全部
  const visibleEvents = selectedMission === "ALL"
    ? events
    : events.filter(e => e.mission?.id === selectedMission || !e.mission);

  const calEvents = visibleEvents.map(e => ({ id: e.id, title: e.title, type: e.type, startAt: e.startAt, endAt: e.endAt, location: e.location, description: e.description, audience: e.audience, mission: e.mission }));
  const onCalClick = (id: string) => { const ev = events.find(e => e.id === id); if (ev) openEdit(ev); };

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3">
            <Calendar className="w-6 h-6 text-brand" />
            <h1 className="text-xl md:text-2xl font-bold text-gray-900">行程管理</h1>
          </div>
          <select
            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
            value={selectedMission}
            onChange={e => setSelectedMission(e.target.value)}
          >
            <option value="ALL">全部活動</option>
            {missions.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </div>
        <Button onClick={openAdd}><Plus className="w-4 h-4" /> 新增行程</Button>
      </div>

      {/* 檢視切換 + 日/週導覽 */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        {calView === "week" && (
          <div className="flex items-center gap-2">
            <button onClick={() => setWeekStart(addDays(weekStart, -dayCount))} className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50"><ChevronLeft className="w-4 h-4" /></button>
            <DatePopover value={weekStart} onChange={d => { const x = new Date(d); x.setHours(0, 0, 0, 0); setWeekStart(x); }}>{weekStart.getMonth() + 1}月{weekStart.getDate()}日 – {weekEnd.getMonth() + 1}月{weekEnd.getDate()}日</DatePopover>
            <button onClick={() => setWeekStart(addDays(weekStart, dayCount))} className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50"><ChevronRight className="w-4 h-4" /></button>
            <button onClick={() => setWeekStart(startOfWeek(new Date()))} className="text-xs px-2.5 py-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50">本週</button>
          </div>
        )}
        {calView === "day" && (
          <div className="flex items-center gap-2">
            <button onClick={() => setCalDay(addDays(calDay, -1))} className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50"><ChevronLeft className="w-4 h-4" /></button>
            <DatePopover value={calDay} onChange={setCalDay}>{calDay.toLocaleDateString("zh-TW", { year: "numeric", month: "long", day: "numeric", weekday: "long" })}</DatePopover>
            <button onClick={() => setCalDay(addDays(calDay, 1))} className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50"><ChevronRight className="w-4 h-4" /></button>
            <button onClick={() => { const d = new Date(); d.setHours(0, 0, 0, 0); setCalDay(d); }} className="text-xs px-2.5 py-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50">今天</button>
          </div>
        )}
        <div className="flex gap-1 bg-gray-100 rounded-lg p-1 ml-auto">
          {[{ k: "list" as const, l: "列表" }, { k: "day" as const, l: "日" }, { k: "week" as const, l: dayCount === 7 ? "週" : "四日" }].map(t => (
            <button key={t.k} onClick={() => setCalView(t.k)} className="px-3 py-1.5 rounded-md text-sm font-medium transition-colors" style={calView === t.k ? { backgroundColor: "#fff", color: "#A8894E" } : { color: "#6b7280" }}>{t.l}</button>
          ))}
        </div>
      </div>

      {calView === "day" ? (
        <DayCalendar events={calEvents} day={calDay} setDay={setCalDay} onEventClick={onCalClick} />
      ) : calView === "week" ? (
        <WeekCalendar events={calEvents} weekStart={weekStart} setWeekStart={setWeekStart} onEventClick={onCalClick} />
      ) : (
      <div className="space-y-3">
        {visibleEvents.length === 0 && <p className="text-center text-gray-400 py-16">尚未建立行程</p>}
        {visibleEvents.map(e => (
          <Card key={e.id}>
            <CardContent className="py-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant={typeVariant[e.type]} style={e.type === "General" ? { backgroundColor: 'lab(61 0.12 -46.08)', color: '#fff' } : undefined}>{typeLabel[e.type]}</Badge>
                    {e.audience === "INDIVIDUAL"
                      ? <Badge style={{ backgroundColor: "lab(93 -21.8 -5.72)", color: "#0f5f5a" }}>個人：{e.recipients?.join("、") || `${e.recipientIds.length} 人`}</Badge>
                      : <span className="text-xs" style={{ color: '#A8894E' }}>{e.mission ? e.mission.name : "全部"}</span>}
                    <h3 className="text-sm font-semibold text-gray-900">{e.title}</h3>
                  </div>
                  {e.description && <p className="text-sm text-gray-500">{e.description}</p>}
                  <div className="flex items-center gap-4 mt-1.5 text-xs text-gray-400">
                    <span>{fmt(e.startAt)} → {fmt(e.endAt)}</span>
                    {e.location && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{e.location}</span>}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => openEdit(e)} className="p-1.5 text-gray-400 hover:text-brand"><Pencil className="w-4 h-4" /></button>
                  <button onClick={() => duplicate(e)} title="複製（時間 +2 小時）" className="p-1.5 text-gray-400 hover:text-brand"><Copy className="w-4 h-4" /></button>
                  <button onClick={() => del(e.id)} className="p-1.5 text-gray-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      )}

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editing ? "編輯行程" : "新增行程"} className="max-w-[38.4rem]">
        <form onSubmit={save} className="space-y-3">
          <div className="flex gap-2">
            {[{ v: "ALL", l: "大會" }, { v: "INDIVIDUAL", l: "個人" }].map(o => (
              <label key={o.v} className="flex items-center gap-2 px-4 py-2 rounded-lg border text-sm cursor-pointer" style={choiceStyle(form.audience === o.v)}>
                <input type="radio" checked={form.audience === o.v} onChange={() => setForm(p => ({ ...p, audience: o.v }))} className="accent-[#C0A163]" />
                {o.l}
              </label>
            ))}
          </div>

          {form.audience === "ALL" ? (
            <Select value={form.missionId} onChange={e => setForm(p => ({ ...p, missionId: e.target.value }))}>
              <option value="">所屬活動：全部</option>
              {missions.map(m => <option key={m.id} value={m.id}>所屬活動：{m.name}</option>)}
            </Select>
          ) : (
            <div>
              {recipients.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {recipients.map(r => (
                    <span key={r.id} className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs" style={{ backgroundColor: '#FAF5EC', color: '#A8894E' }}>
                      {r.label}
                      <button type="button" onClick={() => removeRecipient(r.id)}><X className="w-3 h-3" /></button>
                    </span>
                  ))}
                </div>
              )}
              <div className="relative">
                <Input value={recipientQ} onChange={e => setRecipientQ(e.target.value)} placeholder="輸入姓名 / 英文暱稱 / 職稱指派志工" />
                {suggestions.length > 0 && (
                  <div className="absolute z-10 left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-56 overflow-y-auto">
                    {suggestions.map(s => (
                      <button key={s.id} type="button" onClick={() => addRecipient(s)} className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50">
                        <span className="font-medium text-gray-800">{s.englishNickname ? `${s.englishNickname}(${s.name})` : s.name}</span>
                        {s.profession && <span className="text-xs text-gray-400 ml-2">{s.profession}</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
          <Input placeholder="行程名稱" value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} required />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <DateTimePicker
              value={form.startAt}
              placeholder={form.allDay ? "選擇日期" : "選擇開始時間"}
              onConfirm={startAt => setForm(p => {
                if (p.allDay) {
                  const dk = dateOf(startAt);
                  return applyDuration({ ...p, startAt: `${dk}T08:00`, endAt: `${dk}T20:00` });
                }
                return applyDuration({ ...p, startAt, endAt: (!p.endAt || p.endAt <= startAt) ? addHoursLocal(startAt, 2) : p.endAt });
              })}
            />
            {!form.allDay && (
              <DateTimePicker
                value={form.endAt}
                placeholder="選擇結束時間"
                onConfirm={endAt => setForm(p => applyDuration({ ...p, endAt }))}
              />
            )}
          </div>
          <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
            <input
              type="checkbox"
              checked={form.allDay}
              onChange={e => setForm(p => {
                if (e.target.checked) {
                  const dk = p.startAt ? dateOf(p.startAt) : new Date().toISOString().slice(0, 10);
                  return applyDuration({ ...p, allDay: true, startAt: `${dk}T08:00`, endAt: `${dk}T20:00` });
                }
                return { ...p, allDay: false };
              })}
              className="rounded"
            />
            整日（08:00 – 20:00）
          </label>
          <div className="grid grid-cols-2 gap-3">
            <Input placeholder="地點" value={form.location} onChange={e => setForm(p => ({ ...p, location: e.target.value }))} />
            <Select value={form.type} onChange={e => setForm(p => ({ ...p, type: e.target.value }))}>
              {EVENT_TYPES.map(t => <option key={t} value={t}>類型：{typeLabel[t]}</option>)}
            </Select>
          </div>
          <Textarea rows={3} placeholder="說明" value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} />
          {form.audience === "ALL" && (
            <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
              <input type="checkbox" checked={form.isPublic} onChange={e => setForm(p => ({ ...p, isPublic: e.target.checked }))} className="rounded" />
              公開給志工查看
            </label>
          )}
          <div className="flex gap-3 justify-end">
            <Button type="button" variant="outline" onClick={() => setShowModal(false)}>取消</Button>
            <Button type="submit">{editing ? "儲存" : "新增"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
