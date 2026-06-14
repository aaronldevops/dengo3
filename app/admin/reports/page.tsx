"use client";
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BarChart3, Download } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, PieChart, Pie, Cell, ResponsiveContainer, Legend } from "recharts";

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899"];

function downloadCSV(data: Record<string, unknown>[], filename: string) {
  if (data.length === 0) return;
  const keys = Object.keys(data[0]);
  const csv = [keys.join(","), ...data.map(row => keys.map(k => JSON.stringify(row[k] ?? "")).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState("volunteers");
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(false);
  const [missions, setMissions] = useState<{ id: string; name: string }[]>([]);
  const [selectedMission, setSelectedMission] = useState("");

  useEffect(() => {
    fetch("/api/missions").then(r => r.json()).then((ms: { id: string; name: string; createdAt: string }[]) => {
      setMissions(ms.map(m => ({ id: m.id, name: m.name })));
      const newest = [...ms].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
      if (newest) setSelectedMission(prev => prev || newest.id);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const m = selectedMission ? `&missionId=${selectedMission}` : "";
    fetch(`/api/reports?type=${activeTab}${m}`)
      .then(r => r.json())
      .then(d => { setData(d); setLoading(false); });
  }, [activeTab, selectedMission]);

  const tabs = [
    { key: "volunteers", label: "志工統計" },
    { key: "rooms", label: "住宿統計" },
    { key: "equipment", label: "器材統計" },
    { key: "pickups", label: "接送統計" },
  ];

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <BarChart3 className="w-6 h-6 text-brand" />
        <h1 className="text-2xl font-bold text-gray-900">統計報表</h1>
        <select
          className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
          value={selectedMission}
          onChange={e => setSelectedMission(e.target.value)}
        >
          <option value="">不分活動</option>
          {missions.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        {activeTab === "equipment" && selectedMission && (
          <span className="text-xs text-gray-400">（器材為共用，不分活動）</span>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 rounded-xl p-1 mb-8 w-fit">
        {tabs.map(t => (
          <button
            key={t.key}
            onClick={() => setActiveTab(t.key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === t.key ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading && <div className="text-center text-gray-400 py-16">載入中...</div>}

      {!loading && data && activeTab === "volunteers" && (
        <VolunteerReport data={data as { total: number; approved: number; pending: number; rejected: number; byNationality: { nationality: string; count: number }[] }} />
      )}
      {!loading && data && activeTab === "rooms" && (
        <RoomReport data={data as unknown as { roomNumber: string; capacity: number; occupied: number; building: string | null; type: string; occupants: unknown[] }[]} />
      )}
      {!loading && data && activeTab === "equipment" && (
        <EquipmentReport data={data as unknown as { name: string; category: string; total: number; available: number; checkedOut: number }[]} />
      )}
      {!loading && data && activeTab === "pickups" && (
        <PickupReport data={data as unknown as { volunteer: string; flight: string; airline: string; airport: string; scheduledAt: string; status: string; driver: string | null }[]} />
      )}
    </div>
  );
}

function VolunteerReport({ data }: { data: { total: number; approved: number; pending: number; rejected: number; byNationality: { nationality: string; count: number }[] } }) {
  const statusData = [
    { name: "確認出發", value: data.approved },
    { name: "尚未提供航班資訊", value: data.pending },
    { name: "未核准", value: data.rejected },
  ];
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-4 gap-4">
        {[["志工總數", data.total, "bg-brand-light text-brand-dark"], ["確認出發", data.approved, "bg-green-50 text-green-700"], ["尚未提供航班資訊", data.pending, "bg-amber-50 text-amber-700"], ["未核准", data.rejected, "bg-red-50 text-red-700"]].map(([l, v, c]) => (
          <div key={l as string} className={`rounded-xl p-5 ${c as string}`}>
            <p className="text-3xl font-bold">{v as number}</p>
            <p className="text-sm font-medium mt-1">{l as string}</p>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle>審核狀態分布</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={statusData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, percent }) => `${name ?? ""} ${(((percent as number) ?? 0) * 100).toFixed(0)}%`}>
                  {statusData.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>國籍分布</CardTitle>
              <Button size="sm" variant="outline" onClick={() => downloadCSV(data.byNationality, "nationalities.csv")}><Download className="w-4 h-4" /></Button>
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={data.byNationality.slice(0, 10)}>
                <XAxis dataKey="nationality" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function RoomReport({ data }: { data: { roomNumber: string; capacity: number; occupied: number; building: string | null; type: string; occupants: unknown[] }[] }) {
  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button size="sm" variant="outline" onClick={() => downloadCSV(data.map(r => ({ ...r, occupants: undefined })), "rooms.csv")}><Download className="w-4 h-4 mr-1.5" />匯出 CSV</Button>
      </div>
      <Card>
        <CardHeader><CardTitle>住宿佔用率</CardTitle></CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={data}>
              <XAxis dataKey="roomNumber" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="capacity" name="容量" fill="#e5e7eb" radius={[4, 4, 0, 0]} />
              <Bar dataKey="occupied" name="已住" fill="#3b82f6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}

function EquipmentReport({ data }: { data: { name: string; category: string; total: number; available: number; checkedOut: number }[] }) {
  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button size="sm" variant="outline" onClick={() => downloadCSV(data, "equipment.csv")}><Download className="w-4 h-4 mr-1.5" />匯出 CSV</Button>
      </div>
      <Card>
        <CardHeader><CardTitle>器材借用狀況</CardTitle></CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data} layout="vertical">
              <XAxis type="number" tick={{ fontSize: 11 }} />
              <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="available" name="可用" fill="#10b981" radius={[0, 4, 4, 0]} stackId="a" />
              <Bar dataKey="checkedOut" name="借出中" fill="#f59e0b" radius={[0, 4, 4, 0]} stackId="a" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}

function PickupReport({ data }: { data: { volunteer: string; flight: string; airline: string; airport: string; scheduledAt: string; status: string; driver: string | null }[] }) {
  const statusCounts = data.reduce<Record<string, number>>((acc, p) => { acc[p.status] = (acc[p.status] || 0) + 1; return acc; }, {});
  const pieData = Object.entries(statusCounts).map(([name, value]) => ({ name, value }));
  const statusLabel: Record<string, string> = { PENDING: "待處理", CONFIRMED: "已確認", COMPLETED: "已完成", CANCELLED: "已取消" };

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button size="sm" variant="outline" onClick={() => downloadCSV(data, "pickups.csv")}><Download className="w-4 h-4 mr-1.5" />匯出 CSV</Button>
      </div>
      <div className="grid grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle>接送任務狀態</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" outerRadius={70} dataKey="value" label={({ name, value }) => `${statusLabel[name as string] || name}: ${value}`}>
                  {pieData.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
                </Pie>
                <Tooltip formatter={(v, n) => [v, statusLabel[n as string] || n]} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>明細列表（{data.length} 筆）</CardTitle></CardHeader>
          <CardContent className="max-h-64 overflow-y-auto">
            <table className="w-full text-xs">
              <thead><tr className="border-b"><th className="text-left py-1.5 font-medium text-gray-500">志工</th><th className="text-left py-1.5 font-medium text-gray-500">航班</th><th className="text-left py-1.5 font-medium text-gray-500">狀態</th></tr></thead>
              <tbody>
                {data.map((p, i) => (
                  <tr key={i} className="border-b border-gray-50">
                    <td className="py-1.5 text-gray-700">{p.volunteer}</td>
                    <td className="py-1.5 text-gray-500">{p.flight}</td>
                    <td className="py-1.5"><span className="text-brand">{statusLabel[p.status]}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
