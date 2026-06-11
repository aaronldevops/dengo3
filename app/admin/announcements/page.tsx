"use client";
import { useState, useEffect, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Modal } from "@/components/ui/modal";
import { Badge } from "@/components/ui/badge";
import { Plus, Pencil, Trash2, Megaphone } from "lucide-react";

interface Announcement {
  id: string;
  title: string;
  content: string;
  isPublic: boolean;
  publishedAt: string;
  author: { name: string };
}

export default function AnnouncementsPage() {
  const [items, setItems] = useState<Announcement[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Announcement | null>(null);
  const [form, setForm] = useState({ title: "", content: "", isPublic: true });

  const load = useCallback(async () => {
    const res = await fetch("/api/announcements");
    if (res.ok) setItems(await res.json());
  }, []);

  useEffect(() => { load(); }, [load]);

  function openAdd() { setEditing(null); setForm({ title: "", content: "", isPublic: true }); setShowModal(true); }
  function openEdit(a: Announcement) { setEditing(a); setForm({ title: a.title, content: a.content, isPublic: a.isPublic }); setShowModal(true); }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (editing) {
      await fetch("/api/announcements", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: editing.id, ...form }) });
    } else {
      await fetch("/api/announcements", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    }
    setShowModal(false);
    load();
  }

  async function del(id: string) {
    if (!confirm("確定要刪除此公告？")) return;
    await fetch("/api/announcements", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    load();
  }

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Megaphone className="w-6 h-6 text-blue-600" />
          <h1 className="text-2xl font-bold text-gray-900">公告管理</h1>
        </div>
        <Button onClick={openAdd}><Plus className="w-4 h-4" /> 發布公告</Button>
      </div>

      <div className="space-y-3">
        {items.length === 0 && <p className="text-center text-gray-400 py-16">尚無公告</p>}
        {items.map(a => (
          <Card key={a.id}>
            <CardContent className="py-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-gray-900">{a.title}</h3>
                    {a.isPublic ? <Badge variant="success">公開</Badge> : <Badge variant="default">私有</Badge>}
                  </div>
                  <p className="text-sm text-gray-600 mt-1 whitespace-pre-wrap">{a.content}</p>
                  <p className="text-xs text-gray-400 mt-2">{a.author.name} · {new Date(a.publishedAt).toLocaleDateString("zh-TW")}</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => openEdit(a)} className="p-1.5 text-gray-400 hover:text-blue-600"><Pencil className="w-4 h-4" /></button>
                  <button onClick={() => del(a.id)} className="p-1.5 text-gray-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editing ? "編輯公告" : "發布公告"}>
        <form onSubmit={save} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">標題 *</label>
            <Input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">內容 *</label>
            <Textarea rows={6} value={form.content} onChange={e => setForm(p => ({ ...p, content: e.target.value }))} required />
          </div>
          <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
            <input type="checkbox" checked={form.isPublic} onChange={e => setForm(p => ({ ...p, isPublic: e.target.checked }))} className="rounded" />
            公開給志工查看
          </label>
          <div className="flex gap-3 justify-end">
            <Button type="button" variant="outline" onClick={() => setShowModal(false)}>取消</Button>
            <Button type="submit">{editing ? "儲存" : "發布"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
