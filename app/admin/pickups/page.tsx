"use client";
import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Modal } from "@/components/ui/modal";
import { Badge } from "@/components/ui/badge";
import { Car, Phone, Plane } from "lucide-react";
import { fmt } from "@/lib/utils";

interface Pickup {
  id: string;
  status: string;
  pickupTime: string | null;
  driverName: string | null;
  vehicle: string | null;
  notes: string | null;
  user: { id: string; name: string; phone: string | null; email: string };
  flightInfo: { id: string; flightNumber: string; airline: string; direction: string; scheduledAt: string; airport: string };
}

interface NeedsPickup {
  id: string; userId: string; flightNumber: string; airline: string; direction: string; scheduledAt: string; airport: string;
  user: { name: string; phone: string | null };
  airportPickup: null;
}

const statusLabel: Record<string, string> = { PENDING: "待處理", CONFIRMED: "已確認", COMPLETED: "已完成", CANCELLED: "已取消" };
const statusVariant: Record<string, "warning" | "info" | "success" | "danger"> = { PENDING: "warning", CONFIRMED: "info", COMPLETED: "success", CANCELLED: "danger" };

export default function PickupsPage() {
  const [pickups, setPickups] = useState<Pickup[]>([]);
  const [missions, setMissions] = useState<{ id: string; name: string }[]>([]);
  const [selectedMission, setSelectedMission] = useState("");
  const [editing, setEditing] = useState<Pickup | null>(null);
  const [form, setForm] = useState({ status: "", driverName: "", vehicle: "", pickupTime: "", notes: "" });

  const load = useCallback(async () => {
    const params = selectedMission ? `?missionId=${selectedMission}` : "";
    const res = await fetch(`/api/pickups${params}`);
    if (res.ok) setPickups(await res.json());
  }, [selectedMission]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    fetch("/api/missions").then(r => r.json()).then((ms: { id: string; name: string; createdAt: string }[]) => {
      setMissions(ms.map(m => ({ id: m.id, name: m.name })));
      const newest = [...ms].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
      if (newest) setSelectedMission(prev => prev || newest.id);
    }).catch(() => {});
  }, []);

  function openEdit(p: Pickup) {
    setEditing(p);
    setForm({ status: p.status, driverName: p.driverName || "", vehicle: p.vehicle || "", pickupTime: p.pickupTime ? new Date(p.pickupTime).toISOString().slice(0, 16) : "", notes: p.notes || "" });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    await fetch("/api/pickups", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: editing.id, ...form }) });
    setEditing(null);
    load();
  }

  const inbound = pickups.filter(p => p.flightInfo.direction === "INBOUND");
  const outbound = pickups.filter(p => p.flightInfo.direction === "OUTBOUND");

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <Car className="w-6 h-6 text-brand" />
        <h1 className="text-xl md:text-2xl font-bold text-gray-900">機場接送管理</h1>
        <select
          className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
          value={selectedMission}
          onChange={e => setSelectedMission(e.target.value)}
        >
          <option value="">不分活動</option>
          {missions.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      </div>

      {pickups.length === 0 ? (
        <p className="text-center text-gray-400 py-16">目前沒有需要接送的志工<br /><span className="text-xs">志工填寫需要接送的航班後，接送任務將自動出現此處</span></p>
      ) : (
        <>
          {[["入境接機", inbound], ["出境送機", outbound]].map(([label, group]) => (
            (group as Pickup[]).length > 0 && (
              <div key={label as string} className="mb-8">
                <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <Plane className="w-4 h-4" />{label as string}
                </h2>
                <div className="space-y-3">
                  {(group as Pickup[]).map(p => (
                    <Card key={p.id}>
                      <CardContent className="py-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <Badge variant={statusVariant[p.status]}>{statusLabel[p.status]}</Badge>
                              <span className="font-medium text-gray-900">{p.user.name}</span>
                            </div>
                            <div className="text-sm text-gray-600 space-y-0.5">
                              <p>航班：{p.flightInfo.flightNumber} ({p.flightInfo.airline}) · {fmt(p.flightInfo.scheduledAt)}</p>
                              <p>機場：{p.flightInfo.airport}</p>
                              {p.user.phone && <p className="flex items-center gap-1"><Phone className="w-3 h-3" />{p.user.phone}</p>}
                              {p.driverName && <p>司機：{p.driverName} {p.vehicle && `· ${p.vehicle}`}</p>}
                              {p.pickupTime && <p>接送時間：{fmt(p.pickupTime)}</p>}
                            </div>
                          </div>
                          <Button size="sm" variant="outline" onClick={() => openEdit(p)}>編輯</Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )
          ))}
        </>
      )}

      {editing && (
        <Modal open={!!editing} onClose={() => setEditing(null)} title="編輯接送任務">
          <form onSubmit={save} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">狀態</label>
              <Select value={form.status} onChange={e => setForm(p => ({ ...p, status: e.target.value }))}>
                <option value="PENDING">待處理</option>
                <option value="CONFIRMED">已確認</option>
                <option value="COMPLETED">已完成</option>
                <option value="CANCELLED">已取消</option>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">司機姓名</label>
                <Input value={form.driverName} onChange={e => setForm(p => ({ ...p, driverName: e.target.value }))} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">車輛</label>
                <Input value={form.vehicle} onChange={e => setForm(p => ({ ...p, vehicle: e.target.value }))} placeholder="車牌 / 廠牌" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">接送時間</label>
              <Input type="datetime-local" value={form.pickupTime} onChange={e => setForm(p => ({ ...p, pickupTime: e.target.value }))} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">備註</label>
              <Input value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} />
            </div>
            <div className="flex gap-3 justify-end">
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>取消</Button>
              <Button type="submit">儲存</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
