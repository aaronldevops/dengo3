"use client";
import { useState, useEffect, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Badge } from "@/components/ui/badge";
import { Plus, Package, Trash2, ArrowRightLeft } from "lucide-react";

interface Equipment {
  id: string;
  name: string;
  category: string;
  totalQty: number;
  availableQty: number;
  notes: string | null;
  assigns: { id: string; user: { id: string; name: string }; assignedAt: string }[];
}

interface Volunteer { id: string; name: string; email: string }

export default function EquipmentPage() {
  const [items, setItems] = useState<Equipment[]>([]);
  const [volunteers, setVolunteers] = useState<Volunteer[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [assignTarget, setAssignTarget] = useState<Equipment | null>(null);
  const [newItem, setNewItem] = useState({ name: "", category: "", totalQty: "1", notes: "" });
  const [assignForm, setAssignForm] = useState({ userId: "", notes: "" });

  const load = useCallback(async () => {
    const [eq, vs] = await Promise.all([
      fetch("/api/equipment").then(r => r.json()),
      fetch("/api/volunteers?status=APPROVED").then(r => r.json()),
    ]);
    setItems(eq);
    setVolunteers(vs);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function addItem(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/equipment", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...newItem, totalQty: parseInt(newItem.totalQty) }),
    });
    setShowAdd(false);
    setNewItem({ name: "", category: "", totalQty: "1", notes: "" });
    load();
  }

  async function delItem(id: string) {
    if (!confirm("確定要刪除此器材？")) return;
    await fetch("/api/equipment", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    load();
  }

  async function assignItem(e: React.FormEvent) {
    e.preventDefault();
    if (!assignTarget) return;
    const res = await fetch("/api/equipment/assign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ equipmentId: assignTarget.id, ...assignForm }),
    });
    if (!res.ok) { const d = await res.json(); alert(d.error); return; }
    setAssignTarget(null);
    setAssignForm({ userId: "", notes: "" });
    load();
  }

  async function returnItem(assignId: string) {
    await fetch("/api/equipment/assign", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: assignId, condition: "Good" }),
    });
    load();
  }

  const grouped = items.reduce<Record<string, Equipment[]>>((acc, i) => {
    if (!acc[i.category]) acc[i.category] = [];
    acc[i.category].push(i);
    return acc;
  }, {});

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Package className="w-6 h-6 text-brand" />
          <h1 className="text-2xl font-bold text-gray-900">器材設備管理</h1>
        </div>
        <Button onClick={() => setShowAdd(true)}><Plus className="w-4 h-4" /> 新增器材</Button>
      </div>

      {Object.keys(grouped).length === 0 && <p className="text-center text-gray-400 py-16">尚無器材資料</p>}

      {Object.entries(grouped).map(([category, categoryItems]) => (
        <div key={category} className="mb-8">
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">{category}</h2>
          <div className="space-y-3">
            {categoryItems.map(item => (
              <Card key={item.id}>
                <CardContent className="py-4">
                  <div className="flex items-start gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-gray-900">{item.name}</span>
                        <Badge variant={item.availableQty === 0 ? "danger" : item.availableQty < item.totalQty ? "warning" : "success"}>
                          {item.availableQty}/{item.totalQty} 可用
                        </Badge>
                      </div>
                      {item.notes && <p className="text-xs text-gray-400 mb-2">{item.notes}</p>}
                      {item.assigns.length > 0 && (
                        <div className="flex flex-wrap gap-2 mt-2">
                          {item.assigns.map(a => (
                            <span key={a.id} className="inline-flex items-center gap-1.5 bg-brand-light text-brand-dark text-xs rounded-full px-2.5 py-1">
                              {a.user.name}
                              <button onClick={() => returnItem(a.id)} className="hover:text-blue-900 ml-0.5">✕</button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex gap-2">
                      {item.availableQty > 0 && (
                        <Button size="sm" variant="outline" onClick={() => setAssignTarget(item)}>
                          <ArrowRightLeft className="w-3.5 h-3.5" /> 借出
                        </Button>
                      )}
                      <button onClick={() => delItem(item.id)} className="p-1.5 text-gray-300 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      ))}

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="新增器材">
        <form onSubmit={addItem} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">器材名稱 *</label>
            <Input value={newItem.name} onChange={e => setNewItem(p => ({ ...p, name: e.target.value }))} required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">分類</label>
              <Input value={newItem.category} onChange={e => setNewItem(p => ({ ...p, category: e.target.value }))} placeholder="攝影 / 音響..." required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">數量</label>
              <Input type="number" min="1" value={newItem.totalQty} onChange={e => setNewItem(p => ({ ...p, totalQty: e.target.value }))} />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">備註</label>
            <Input value={newItem.notes} onChange={e => setNewItem(p => ({ ...p, notes: e.target.value }))} />
          </div>
          <div className="flex gap-3 justify-end">
            <Button type="button" variant="outline" onClick={() => setShowAdd(false)}>取消</Button>
            <Button type="submit">新增</Button>
          </div>
        </form>
      </Modal>

      {assignTarget && (
        <Modal open={!!assignTarget} onClose={() => setAssignTarget(null)} title={`借出：${assignTarget.name}`}>
          <form onSubmit={assignItem} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">借用志工</label>
              <select className="block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm" value={assignForm.userId} onChange={e => setAssignForm(p => ({ ...p, userId: e.target.value }))} required>
                <option value="">請選擇...</option>
                {volunteers.map(v => <option key={v.id} value={v.id}>{v.name} ({v.email})</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">備註</label>
              <Input value={assignForm.notes} onChange={e => setAssignForm(p => ({ ...p, notes: e.target.value }))} />
            </div>
            <div className="flex gap-3 justify-end">
              <Button type="button" variant="outline" onClick={() => setAssignTarget(null)}>取消</Button>
              <Button type="submit">借出</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
