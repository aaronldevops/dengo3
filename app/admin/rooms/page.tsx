"use client";
import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Badge } from "@/components/ui/badge";
import { Plus, Users, Trash2, Pencil } from "lucide-react";

interface Room {
  id: string;
  roomNumber: string | null;
  hotel: { id: string; name: string; missionId: string | null } | null;
  capacity: number;
  type: string;
  checkIn: string | null;
  checkOut: string | null;
  notes: string | null;
  assignments: { id: string; user: { id: string; name: string; email: string; passportName: string | null }; checkIn: string; checkOut: string }[];
}

interface Volunteer { id: string; name: string; email: string }

interface Hotel {
  id: string;
  name: string;
  address: string | null;
  checkIn: string | null;
  checkOut: string | null;
  mission: { id: string; name: string } | null;
}

interface Mission { id: string; name: string; isActive: boolean; createdAt: string }

const ROOM_TYPES = ["One double bed", "Two single beds", "Three single beds"];

function nightCount(checkIn: string, checkOut: string) {
  const days = Math.round((new Date(checkOut).getTime() - new Date(checkIn).getTime()) / 86400000);
  return days > 0 ? days : 0;
}

export default function RoomsPage() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [volunteers, setVolunteers] = useState<Volunteer[]>([]);
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [missions, setMissions] = useState<Mission[]>([]);
  const [newRoom, setNewRoom] = useState({ roomNumber: "", hotelId: "", capacity: "2", type: "One double bed", checkIn: "", checkOut: "", notes: "" });
  const [newHotel, setNewHotel] = useState({ name: "", address: "", missionId: "", checkIn: "", checkOut: "" });
  const [showAdd, setShowAdd] = useState(false);
  const [showAddHotel, setShowAddHotel] = useState(false);
  const [editingHotel, setEditingHotel] = useState<{ id: string; name: string; address: string; missionId: string; checkIn: string; checkOut: string } | null>(null);
  const [editingAssign, setEditingAssign] = useState<{ id: string; label: string; checkIn: string; checkOut: string } | null>(null);
  const [selectedMission, setSelectedMission] = useState("");
  const [viewMode, setViewMode] = useState<"cards" | "list">("cards");
  const [listHotelTab, setListHotelTab] = useState("");
  const [assigning, setAssigning] = useState<Room | null>(null);
  const [assignForm, setAssignForm] = useState({ userId: "", checkIn: "", checkOut: "" });

  const load = useCallback(async () => {
    const [r, v, h, m] = await Promise.all([
      fetch("/api/rooms").then(r => r.json()),
      fetch("/api/volunteers?status=APPROVED").then(r => r.json()),
      fetch("/api/hotels").then(r => r.json()),
      fetch("/api/missions").then(r => r.json()),
    ]);
    setRooms(r);
    setVolunteers(v);
    setHotels(h);
    setMissions(m);
    // 預設選擇最新建立的活動
    setSelectedMission(prev => {
      if (prev) return prev;
      const newest = [...m].sort((a: Mission, b: Mission) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
      return newest?.id ?? "";
    });
  }, []);

  useEffect(() => { load(); }, [load]);

  async function addHotel(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/hotels", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newHotel),
    });
    if (res.ok) {
      setShowAddHotel(false);
      setNewHotel({ name: "", address: "", missionId: "", checkIn: "", checkOut: "" });
      load();
    } else {
      const d = await res.json().catch(() => null);
      alert(d?.error || "新增失敗");
    }
  }

  function openEditHotel(h: Hotel) {
    setEditingHotel({
      id: h.id,
      name: h.name,
      address: h.address ?? "",
      missionId: h.mission?.id ?? "",
      checkIn: h.checkIn ? h.checkIn.slice(0, 10) : "",
      checkOut: h.checkOut ? h.checkOut.slice(0, 10) : "",
    });
  }

  async function saveHotel(e: React.FormEvent) {
    e.preventDefault();
    if (!editingHotel) return;
    const res = await fetch("/api/hotels", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editingHotel),
    });
    if (res.ok) {
      setEditingHotel(null);
      load();
    } else {
      const d = await res.json().catch(() => null);
      alert(d?.error || "儲存失敗");
    }
  }

  async function deleteHotel(id: string) {
    if (!confirm("確定刪除此飯店？")) return;
    await fetch("/api/hotels", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    load();
  }

  async function addRoom(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/rooms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...newRoom, capacity: parseInt(newRoom.capacity) }),
    });
    setShowAdd(false);
    setNewRoom({ roomNumber: "", hotelId: "", capacity: "2", type: "One double bed", checkIn: "", checkOut: "", notes: "" });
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

  async function saveAssignment(e: React.FormEvent) {
    e.preventDefault();
    if (!editingAssign) return;
    const res = await fetch("/api/rooms/assign", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: editingAssign.id, checkIn: editingAssign.checkIn, checkOut: editingAssign.checkOut }),
    });
    if (res.ok) {
      setEditingAssign(null);
      load();
    } else {
      const d = await res.json().catch(() => null);
      alert(d?.error || "儲存失敗");
    }
  }

  async function removeAssignment(id: string) {
    await fetch("/api/rooms/assign", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    load();
  }

  const filteredHotels = hotels.filter(h => h.mission?.id === selectedMission);
  const filteredRooms = rooms.filter(r => r.hotel?.missionId === selectedMission);
  const activeHotelTab = listHotelTab && filteredHotels.some(h => h.id === listHotelTab)
    ? listHotelTab
    : filteredHotels[0]?.id ?? "";
  const listRooms = filteredRooms.filter(r => r.hotel?.id === activeHotelTab);
  const fmtShort = (d: string) => new Date(d).toLocaleDateString("en-US", { month: "numeric", day: "numeric" });

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <h1 className="text-xl md:text-2xl font-bold text-gray-900">住宿房間管理</h1>
          <select
            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
            value={selectedMission}
            onChange={e => setSelectedMission(e.target.value)}
          >
            <option value="">請選擇活動</option>
            {missions.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </div>
        {selectedMission && (
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => { setNewHotel(p => ({ ...p, missionId: selectedMission })); setShowAddHotel(true); }}><Plus className="w-4 h-4" /> 新增飯店</Button>
            <Button onClick={() => setShowAdd(true)}><Plus className="w-4 h-4" /> 新增房間</Button>
          </div>
        )}
      </div>

      {!selectedMission && (
        <p className="text-center text-gray-400 py-20">請先在上方選擇活動，再管理對應的飯店與房間</p>
      )}

      {selectedMission && (
        <div className="flex gap-1 border-b border-gray-200 mb-6">
          {[{ k: "cards" as const, l: "卡片模式" }, { k: "list" as const, l: "清單" }].map(t => (
            <button
              key={t.k}
              type="button"
              onClick={() => setViewMode(t.k)}
              className="px-4 py-2 text-sm font-medium -mb-px border-b-2 transition-colors"
              style={viewMode === t.k
                ? { borderBottomColor: '#C0A163', color: '#A8894E' }
                : { borderBottomColor: 'transparent', color: '#6b7280' }}
            >
              {t.l}
            </button>
          ))}
        </div>
      )}

      {selectedMission && filteredHotels.length > 0 && viewMode === "cards" && (
        <div className="mb-8">
          <h2 className="text-sm font-medium text-gray-500 mb-3">飯店</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredHotels.map(h => (
              <div key={h.id} className="bg-white rounded-xl border border-gray-200 px-4 py-3 flex items-start justify-between">
                <div>
                  <p className="text-sm font-semibold text-gray-900">{h.name}</p>
                  {h.address && <p className="text-xs text-gray-500 mt-0.5">{h.address}</p>}
                  {h.checkIn && h.checkOut && (
                    <p className="text-xs text-gray-500 mt-0.5">
                      {new Date(h.checkIn).toLocaleDateString("zh-TW")} ～ {new Date(h.checkOut).toLocaleDateString("zh-TW")}・{nightCount(h.checkIn, h.checkOut)} 晚
                    </p>
                  )}
                  {h.mission && <p className="text-xs mt-1" style={{ color: '#A8894E' }}>{h.mission.name}</p>}
                </div>
                <div className="flex">
                  <button onClick={() => openEditHotel(h)} className="text-gray-300 hover:text-gray-600 p-1"><Pencil className="w-4 h-4" /></button>
                  <button onClick={() => deleteHotel(h.id)} className="text-gray-300 hover:text-red-500 p-1"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {selectedMission && viewMode === "cards" && (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredRooms.map(r => {
          const occupied = r.assignments.length;
          const pct = Math.round((occupied / r.capacity) * 100);
          const full = occupied >= r.capacity;
          return (
            <Card key={r.id} className={full ? "border-gray-200" : occupied > 0 ? "border-amber-200" : ""}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>{r.roomNumber || "--"}</CardTitle>
                  <div className="flex items-center gap-2">
                    <Badge variant={full ? "default" : occupied > 0 ? "warning" : "success"}>
                      <Users className="w-3 h-3 mr-1" />{occupied}/{r.capacity}
                    </Badge>
                    <button onClick={() => deleteRoom(r.id)} className="text-gray-300 hover:text-red-500 p-1"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 text-xs text-gray-400 mt-1">
                  <span>{r.type}</span>
                  {r.checkIn && r.checkOut && (
                    <span>
                      {new Date(r.checkIn).toLocaleDateString("zh-TW")} ～ {new Date(r.checkOut).toLocaleDateString("zh-TW")}・{nightCount(r.checkIn, r.checkOut)} 晚
                    </span>
                  )}
                </div>
                <div className="w-full bg-gray-100 rounded-full h-1.5 mt-2">
                  <div className={`h-1.5 rounded-full ${full ? "bg-gray-400" : occupied > 0 ? "bg-amber-400" : "bg-green-400"}`} style={{ width: `${pct}%` }} />
                </div>
              </CardHeader>
              <CardContent>
                {r.assignments.length > 0 && (
                  <ul className="space-y-1.5 mb-3">
                    {r.assignments.map(a => (
                      <li key={a.id} className="flex items-start justify-between text-sm bg-gray-50 rounded-lg px-3 py-2">
                        <div>
                          <p className="font-bold text-gray-800">{a.user.passportName || a.user.name}</p>
                          <p className="font-bold text-xs text-gray-600 mt-0.5">
                            {new Date(a.checkIn).toLocaleDateString("zh-TW")} ～ {new Date(a.checkOut).toLocaleDateString("zh-TW")}
                          </p>
                        </div>
                        <div className="flex">
                          <button
                            onClick={() => setEditingAssign({
                              id: a.id,
                              label: a.user.passportName || a.user.name,
                              checkIn: a.checkIn.slice(0, 10),
                              checkOut: a.checkOut.slice(0, 10),
                            })}
                            className="text-gray-300 hover:text-gray-600 p-1"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => removeAssignment(a.id)} className="text-gray-300 hover:text-red-500 p-1"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                {!full && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full"
                    onClick={() => {
                      setAssigning(r);
                      setAssignForm({
                        userId: "",
                        checkIn: r.checkIn ? r.checkIn.slice(0, 10) : "",
                        checkOut: r.checkOut ? r.checkOut.slice(0, 10) : "",
                      });
                    }}
                  >
                    <Plus className="w-4 h-4" /> 分配志工
                  </Button>
                )}
                {r.hotel && (
                  <p className="text-xs font-bold text-gray-700 mt-3 pt-3 border-t border-gray-50">{r.hotel.name}</p>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
      )}

      {/* List mode */}
      {selectedMission && viewMode === "list" && (
        <>
          {filteredHotels.length > 0 && (
            <div className="flex gap-1 flex-wrap relative z-10" style={{ marginBottom: '-1px' }}>
              {filteredHotels.map(h => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => setListHotelTab(h.id)}
                  className="px-4 py-2 text-sm font-medium rounded-t-lg border border-b-0 transition-colors"
                  style={activeHotelTab === h.id
                    ? { backgroundColor: '#FAF5EC', borderColor: '#C0A163', color: '#A8894E' }
                    : { backgroundColor: 'white', borderColor: '#e5e7eb', color: '#6b7280' }}
                >
                  {h.name}
                </button>
              ))}
            </div>
          )}
          <div className="bg-white rounded-b-xl rounded-tr-xl overflow-hidden" style={{ border: '1px solid #C0A163' }}>
            <div className="p-0">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50">
                    <th className="text-left py-2 px-3 font-bold text-gray-500">Room No.</th>
                    <th className="text-left py-2 px-3 font-bold text-gray-500">Room Type</th>
                    <th className="text-left py-2 px-3 font-bold text-gray-500">Stay</th>
                    <th className="text-left py-2 px-3 font-bold text-gray-500">Nights</th>
                    <th className="text-left py-2 px-3 font-bold text-gray-500">Guest</th>
                    <th className="text-left py-2 px-3 font-bold text-gray-500">Name</th>
                    <th className="text-left py-2 px-3 font-bold text-gray-500"></th>
                  </tr>
                </thead>
                <tbody>
                  {listRooms.map(r => (
                    <tr key={r.id} className="border-b border-gray-50">
                      <td className="py-2 px-3 font-bold text-gray-900">{r.roomNumber || "--"}</td>
                      <td className="py-2 px-3 font-bold text-gray-700">{r.type}</td>
                      <td className="py-2 px-3 font-bold text-gray-700">
                        {r.checkIn && r.checkOut ? `${fmtShort(r.checkIn)} ~ ${fmtShort(r.checkOut)}` : "—"}
                      </td>
                      <td className="py-2 px-3 font-bold text-gray-700">{r.checkIn && r.checkOut ? `${nightCount(r.checkIn, r.checkOut)} nights` : "—"}</td>
                      <td className="py-2 px-3 font-bold text-gray-700">{r.assignments.length}</td>
                      <td className="py-2 px-3 font-bold text-gray-700">
                        {r.assignments.map(a => a.user.passportName || a.user.name).join(", ") || "—"}
                      </td>
                      <td className="py-2 px-3">
                        <button onClick={() => deleteRoom(r.id)} className="text-gray-300 hover:text-red-500 p-1"><Trash2 className="w-3.5 h-3.5" /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {listRooms.length === 0 && <p className="text-center text-gray-400 py-12 text-sm">No rooms for this hotel</p>}
            </div>
          </div>
        </>
      )}

      {/* Add room modal */}
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="新增房間">
        <form onSubmit={addRoom} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">飯店</label>
              <select
                className="block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                value={newRoom.hotelId}
                onChange={e => {
                  const id = e.target.value;
                  const h = hotels.find(x => x.id === id);
                  setNewRoom(p => ({
                    ...p,
                    hotelId: id,
                    checkIn: h?.checkIn ? h.checkIn.slice(0, 10) : p.checkIn,
                    checkOut: h?.checkOut ? h.checkOut.slice(0, 10) : p.checkOut,
                  }));
                }}
              >
                <option value="">未指定</option>
                {filteredHotels.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">房號</label>
              <Input value={newRoom.roomNumber} onChange={e => setNewRoom(p => ({ ...p, roomNumber: e.target.value }))} placeholder="選填" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">容納人數</label>
              <Input type="number" min="1" value={newRoom.capacity} onChange={e => setNewRoom(p => ({ ...p, capacity: e.target.value }))} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">房型</label>
              <select
                className="block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                value={newRoom.type}
                onChange={e => setNewRoom(p => ({ ...p, type: e.target.value }))}
              >
                {ROOM_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">入住日期</label>
              <Input type="date" value={newRoom.checkIn} onChange={e => setNewRoom(p => ({ ...p, checkIn: e.target.value }))} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">退房日期</label>
              <Input type="date" value={newRoom.checkOut} onChange={e => setNewRoom(p => ({ ...p, checkOut: e.target.value }))} />
            </div>
          </div>
          {newRoom.checkIn && newRoom.checkOut && (
            <p className="text-sm" style={{ color: '#A8894E' }}>
              共 {nightCount(newRoom.checkIn, newRoom.checkOut)} 晚
            </p>
          )}
          <div className="flex gap-3 justify-end">
            <Button type="button" variant="outline" onClick={() => setShowAdd(false)}>取消</Button>
            <Button type="submit">新增</Button>
          </div>
        </form>
      </Modal>

      {/* Add hotel modal */}
      <Modal open={showAddHotel} onClose={() => setShowAddHotel(false)} title="新增飯店">
        <form onSubmit={addHotel} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">飯店名稱 <span className="text-red-500">*</span></label>
            <Input value={newHotel.name} onChange={e => setNewHotel(p => ({ ...p, name: e.target.value }))} required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">地址</label>
            <Input value={newHotel.address} onChange={e => setNewHotel(p => ({ ...p, address: e.target.value }))} placeholder="選填" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">所屬活動</label>
            <select
              className="block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
              value={newHotel.missionId}
              onChange={e => setNewHotel(p => ({ ...p, missionId: e.target.value }))}
            >
              <option value="">不指定</option>
              {missions.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">預計入住日期</label>
              <Input type="date" value={newHotel.checkIn} onChange={e => setNewHotel(p => ({ ...p, checkIn: e.target.value }))} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">預計退房日期</label>
              <Input type="date" value={newHotel.checkOut} onChange={e => setNewHotel(p => ({ ...p, checkOut: e.target.value }))} />
            </div>
          </div>
          {newHotel.checkIn && newHotel.checkOut && (
            <p className="text-sm" style={{ color: '#A8894E' }}>共 {nightCount(newHotel.checkIn, newHotel.checkOut)} 晚</p>
          )}
          <div className="flex gap-3 justify-end">
            <Button type="button" variant="outline" onClick={() => setShowAddHotel(false)}>取消</Button>
            <Button type="submit">新增</Button>
          </div>
        </form>
      </Modal>

      {/* Edit hotel modal */}
      {editingHotel && (
        <Modal open onClose={() => setEditingHotel(null)} title="編輯飯店">
          <form onSubmit={saveHotel} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">飯店名稱 <span className="text-red-500">*</span></label>
              <Input value={editingHotel.name} onChange={e => setEditingHotel(p => p && ({ ...p, name: e.target.value }))} required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">地址</label>
              <Input value={editingHotel.address} onChange={e => setEditingHotel(p => p && ({ ...p, address: e.target.value }))} placeholder="選填" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">所屬活動</label>
              <select
                className="block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                value={editingHotel.missionId}
                onChange={e => setEditingHotel(p => p && ({ ...p, missionId: e.target.value }))}
              >
                <option value="">不指定</option>
                {missions.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">預計入住日期</label>
                <Input type="date" value={editingHotel.checkIn} onChange={e => setEditingHotel(p => p && ({ ...p, checkIn: e.target.value }))} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">預計退房日期</label>
                <Input type="date" value={editingHotel.checkOut} onChange={e => setEditingHotel(p => p && ({ ...p, checkOut: e.target.value }))} />
              </div>
            </div>
            {editingHotel.checkIn && editingHotel.checkOut && (
              <p className="text-sm" style={{ color: '#A8894E' }}>共 {nightCount(editingHotel.checkIn, editingHotel.checkOut)} 晚</p>
            )}
            <div className="flex gap-3 justify-end">
              <Button type="button" variant="outline" onClick={() => setEditingHotel(null)}>取消</Button>
              <Button type="submit">儲存</Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Edit assignment modal */}
      {editingAssign && (
        <Modal open onClose={() => setEditingAssign(null)} title={`編輯住宿：${editingAssign.label}`}>
          <form onSubmit={saveAssignment} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">入住日期</label>
                <Input type="date" value={editingAssign.checkIn} onChange={e => setEditingAssign(p => p && ({ ...p, checkIn: e.target.value }))} required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">退房日期</label>
                <Input type="date" value={editingAssign.checkOut} onChange={e => setEditingAssign(p => p && ({ ...p, checkOut: e.target.value }))} required />
              </div>
            </div>
            {editingAssign.checkIn && editingAssign.checkOut && (
              <p className="text-sm" style={{ color: '#A8894E' }}>共 {nightCount(editingAssign.checkIn, editingAssign.checkOut)} 晚</p>
            )}
            <div className="flex gap-3 justify-end">
              <Button type="button" variant="outline" onClick={() => setEditingAssign(null)}>取消</Button>
              <Button type="submit">儲存</Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Assign volunteer modal */}
      {assigning && (
        <Modal open={!!assigning} onClose={() => setAssigning(null)} title={`分配志工至 ${assigning.roomNumber ? `房間 ${assigning.roomNumber}` : assigning.hotel?.name || "未命名房間"}`}>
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
