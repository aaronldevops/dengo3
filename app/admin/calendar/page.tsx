"use client";
import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Modal } from "@/components/ui/modal";
import { Badge } from "@/components/ui/badge";
import { Plus, Pencil, Trash2, Calendar, MapPin } from "lucide-react";
import { fmt } from "@/lib/utils";

interface Event {
  id: string;
  title: string;
  description: string | null;
  startAt: string;
  endAt: string;
  location: string | null;
  type: string;
  isPublic: boolean;
}

const EVENT_TYPES = ["General", "Training", "Meeting", "Activity", "Ceremony"];
const typeVariant: Record<string, "default" | "info" | "warning" | "success" | "danger"> = {
  General: "default", Training: "info", Meeting: "warning", Activity: "success", Ceremony: "danger",
};
const typeLabel: Record<string, string> = {
  General: "一般", Training: "訓練", Meeting: "會議", Activity: "活動", Ceremony: "典禮",
};

function emptyForm() {
  return { title: "", description: "", startAt: "", endAt: "", location: "", type: "General", isPublic: true };
}

export default function CalendarPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Event | null>(null);
  const [form, setForm] = useState(emptyForm());

  const load = useCallback(async () => {
    const res = await fetch("/api/events");
    if (res.ok) setEvents(await res.json());
  }, []);

  useEffect(() => { load(); }, [load]);

  function openAdd() { setEditing(null); setForm(emptyForm()); setShowModal(true); }
  function openEdit(e: Event) {
    setEditing(e);
    setForm({ title: e.title, description: e.description || "", startAt: new Date(e.startAt).toISOString().slice(0, 16), endAt: new Date(e.endAt).toISOString().slice(0, 16), location: e.location || "", type: e.type, isPublic: e.isPublic });
    setShowModal(true);
  }

  async function save(ev: React.FormEvent) {
    ev.preventDefault();
    if (editing) {
      await fetch("/api/events", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: editing.id, ...form }) });
    } else {
      await fetch("/api/events", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    }
    setShowModal(false);
    load();
  }

  async function del(id: string) {
    if (!confirm("確定要刪除此活動？")) return;
    await fetch("/api/events", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    load();
  }

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Calendar className="w-6 h-6 text-blue-600" />
          <h1 className="text-2xl font-bold text-gray-900">行事曆管理</h1>
        </div>
        <Button onClick={openAdd}><Plus className="w-4 h-4" /> 新增活動</Button>
      </div>

      <div className="space-y-3">
        {events.length === 0 && <p className="text-center text-gray-400 py-16">尚未建立活動</p>}
        {events.map(e => (
          <Card key={e.id}>
            <CardContent className="py-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant={typeVariant[e.type]}>{typeLabel[e.type]}</Badge>
                    {!e.isPublic && <Badge variant="default">非公開</Badge>}
                    <h3 className="text-sm font-semibold text-gray-900">{e.title}</h3>
                  </div>
                  {e.description && <p className="text-sm text-gray-500">{e.description}</p>}
                  <div className="flex items-center gap-4 mt-1.5 text-xs text-gray-400">
                    <span>{fmt(e.startAt)} → {fmt(e.endAt)}</span>
                    {e.location && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{e.location}</span>}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => openEdit(e)} className="p-1.5 text-gray-400 hover:text-blue-600"><Pencil className="w-4 h-4" /></button>
                  <button onClick={() => del(e.id)} className="p-1.5 text-gray-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editing ? "編輯活動" : "新增活動"}>
        <form onSubmit={save} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">活動名稱 *</label>
            <Input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">開始時間 *</label>
              <Input type="datetime-local" value={form.startAt} onChange={e => setForm(p => ({ ...p, startAt: e.target.value }))} required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">結束時間 *</label>
              <Input type="datetime-local" value={form.endAt} onChange={e => setForm(p => ({ ...p, endAt: e.target.value }))} required />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">地點</label>
              <Input value={form.location} onChange={e => setForm(p => ({ ...p, location: e.target.value }))} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">類型</label>
              <Select value={form.type} onChange={e => setForm(p => ({ ...p, type: e.target.value }))}>
                {EVENT_TYPES.map(t => <option key={t} value={t}>{typeLabel[t]}</option>)}
              </Select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">說明</label>
            <Textarea rows={3} value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} />
          </div>
          <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
            <input type="checkbox" checked={form.isPublic} onChange={e => setForm(p => ({ ...p, isPublic: e.target.checked }))} className="rounded" />
            公開給志工查看
          </label>
          <div className="flex gap-3 justify-end">
            <Button type="button" variant="outline" onClick={() => setShowModal(false)}>取消</Button>
            <Button type="submit">{editing ? "儲存" : "新增"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
