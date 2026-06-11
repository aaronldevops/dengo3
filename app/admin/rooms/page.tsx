"use client";
import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Badge } from "@/components/ui/badge";
import { Plus, Users, Trash2 } from "lucide-react";

interface Room {
  id: string;
  roomNumber: string;
  building: string | null;
  floor: number | null;
  capacity: number;
  type: string;
  notes: string | null;
  assignments: { id: string; user: { id: string; name: string; email: string }; checkIn: string; checkOut: string }[];
}

interface Volunteer { id: string; name: string; email: string }

export default function RoomsPage() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [volunteers, setVolunteers] = useState<Volunteer[]>([]);
  const [newRoom, setNewRoom] = useState({ roomNumber: "", building: "", floor: "", capacity: "2", type: "Standard", notes: "" });
  const [showAdd, setShowAdd] = useState(false);
  const [assigning, setAssigning] = useState<Room | null>(null);
  const [assignForm, setAssignForm] = useState({ userId: "", checkIn: "", checkOut: "" });

  const load = useCallback(async () => {
    const [r, v] = await Promise.all([
      fetch("/api/rooms").then(r => r.json()),
      fetch("/api/volunteers?status=APPROVED").then(r => r.json()),
    ]);
    setRooms(r);
    setVolunteers(v);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function addRoom(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/rooms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...newRoom, floor: newRoom.floor ? parseInt(newRoom.floor) : null, capacity: parseInt(newRoom.capacity) }),
    });
    setShowAdd(false);
    setNewRoom({ roomNumber: "", building: "", floor: "", capacity: "2", type: "Standard", notes: "" });
    load();
  }

  async function deleteRoom(id: string) {
    if (!confirm("確定要刪除此房間？")) return;
    await fetch("/api/rooms", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    load();
  }

  async function assign(e: React.FormEvent) {
    e.preventDefault();
    if (!assigning) return;
    const res = await fetch("/api/rooms/assign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...assignForm, roomId: assigning.id }),
    });
    if (!res.ok) {
      const d = await res.json();
      alert(d.error);
    } else {
      setAssigning(null);
      setAssignForm({ userId: "", checkIn: "", checkOut: "" });
      load();
    }
  }

  async function removeAssignment(id: string) {
    await fetch("/api/rooms/assign", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    load();
  }

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">住宿房間管理</h1>
        <Button onClick={() => setShowAdd(true)}><Plus className="w-4 h-4" /> 新增房間</Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {rooms.map(r => {
          const occupied = r.assignments.length;
          const pct = Math.round((occupied / r.capacity) * 100);
          const full = occupied >= r.capacity;
          return (
            <Card key={r.id} className={full ? "border-red-200" : occupied > 0 ? "border-amber-200" : ""}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>房間 {r.roomNumber}</CardTitle>
                  <div className="flex items-center gap-2">
                    <Badge variant={full ? "danger" : occupied > 0 ? "warning" : "success"}>
                      <Users className="w-3 h-3 mr-1" />{occupied}/{r.capacity}
                    </Badge>
                    <button onClick={() => deleteRoom(r.id)} className="text-gray-300 hover:text-red-500 p-1"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
                <div className="flex gap-2 text-xs text-gray-400 mt-1">
                  {r.building && <span>{r.building}</span>}
                  {r.floor != null && <span>{r.floor}樓</span>}
                  <span>{r.type}</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-1.5 mt-2">
                  <div className={`h-1.5 rounded-full ${full ? "bg-red-400" : occupied > 0 ? "bg-amber-400" : "bg-green-400"}`} style={{ width: `${pct}%` }} />
                </div>
              </CardHeader>
              <CardContent>
                {r.assignments.length > 0 && (
                  <ul className="space-y-1.5 mb-3">
                    {r.assignments.map(a => (
                      <li key={a.id} className="flex items-center justify-between text-sm bg-gray-50 rounded-lg px-3 py-1.5">
                        <span className="text-gray-700">{a.user.name}</span>
                        <button onClick={() => removeAssignment(a.id)} className="text-gray-300 hover:text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                      </li>
                    ))}
                  </ul>
                )}
                {!full && (
                  <Button size="sm" variant="outline" className="w-full" onClick={() => setAssigning(r)}>
                    <Plus className="w-4 h-4" /> 分配志工
                  </Button>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Add room modal */}
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="新增房間">
        <form onSubmit={addRoom} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">房號 *</label>
              <Input value={newRoom.roomNumber} onChange={e => setNewRoom(p => ({ ...p, roomNumber: e.target.value }))} required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">容納人數</label>
              <Input type="number" min="1" value={newRoom.capacity} onChange={e => setNewRoom(p => ({ ...p, capacity: e.target.value }))} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">棟別</label>
              <Input value={newRoom.building} onChange={e => setNewRoom(p => ({ ...p, building: e.target.value }))} placeholder="A棟" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">樓層</label>
              <Input type="number" value={newRoom.floor} onChange={e => setNewRoom(p => ({ ...p, floor: e.target.value }))} />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">房型</label>
            <Input value={newRoom.type} onChange={e => setNewRoom(p => ({ ...p, type: e.target.value }))} placeholder="Standard / Suite..." />
          </div>
          <div className="flex gap-3 justify-end">
            <Button type="button" variant="outline" onClick={() => setShowAdd(false)}>取消</Button>
            <Button type="submit">新增</Button>
          </div>
        </form>
      </Modal>

      {/* Assign volunteer modal */}
      {assigning && (
        <Modal open={!!assigning} onClose={() => setAssigning(null)} title={`分配志工至房間 ${assigning.roomNumber}`}>
          <form onSubmit={assign} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">選擇志工</label>
              <select className="block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm" value={assignForm.userId} onChange={e => setAssignForm(p => ({ ...p, userId: e.target.value }))} required>
                <option value="">請選擇...</option>
                {volunteers.filter(v => !assigning.assignments.find(a => a.user.id === v.id)).map(v => (
                  <option key={v.id} value={v.id}>{v.name} ({v.email})</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">入住日期</label>
                <Input type="date" value={assignForm.checkIn} onChange={e => setAssignForm(p => ({ ...p, checkIn: e.target.value }))} required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">退房日期</label>
                <Input type="date" value={assignForm.checkOut} onChange={e => setAssignForm(p => ({ ...p, checkOut: e.target.value }))} required />
              </div>
            </div>
            <div className="flex gap-3 justify-end">
              <Button type="button" variant="outline" onClick={() => setAssigning(null)}>取消</Button>
              <Button type="submit">分配</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
