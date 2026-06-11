"use client";
import { useState, useEffect, useCallback } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { Search, ChevronDown, ChevronUp } from "lucide-react";
import { fmt, fmtDate } from "@/lib/utils";

interface Volunteer {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  status: string;
  createdAt: string;
  passportInfo: { number: string; nationality: string; expiryDate: string } | null;
  flights: { id: string; flightNumber: string; airline: string; direction: string; scheduledAt: string; airport: string; needsPickup: boolean }[];
  groupMembers: { group: { name: string } }[];
  roomAssignments: { room: { roomNumber: string } }[];
}

const statusLabel: Record<string, string> = { PENDING: "待審核", APPROVED: "已核准", REJECTED: "未核准" };
const statusVariant: Record<string, "warning" | "success" | "danger"> = { PENDING: "warning", APPROVED: "success", REJECTED: "danger" };

export default function VolunteersPage() {
  const [volunteers, setVolunteers] = useState<Volunteer[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selected, setSelected] = useState<Volunteer | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (statusFilter) params.set("status", statusFilter);
    const res = await fetch(`/api/volunteers?${params}`);
    if (res.ok) setVolunteers(await res.json());
  }, [search, statusFilter]);

  useEffect(() => { load(); }, [load]);

  async function updateStatus(id: string, status: string) {
    await fetch("/api/volunteers", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status }) });
    load();
    if (selected?.id === id) setSelected(prev => prev ? { ...prev, status } : prev);
  }

  function toggleExpand(id: string) {
    setExpanded(prev => { const s = new Set(prev); s.has(id) ? s.delete(id) : s.add(id); return s; });
  }

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">志工管理</h1>

      <div className="flex gap-3 mb-6">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input className="pl-9" placeholder="搜尋姓名或信箱..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="w-36">
          <option value="">全部狀態</option>
          <option value="PENDING">待審核</option>
          <option value="APPROVED">已核准</option>
          <option value="REJECTED">未核准</option>
        </Select>
      </div>

      <Card>
        <CardContent className="p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 rounded-t-xl">
                <th className="text-left py-3 px-4 font-medium text-gray-500 rounded-tl-xl"></th>
                <th className="text-left py-3 px-4 font-medium text-gray-500">姓名</th>
                <th className="text-left py-3 px-4 font-medium text-gray-500">電子郵件</th>
                <th className="text-left py-3 px-4 font-medium text-gray-500">國籍</th>
                <th className="text-left py-3 px-4 font-medium text-gray-500">分組</th>
                <th className="text-left py-3 px-4 font-medium text-gray-500">狀態</th>
                <th className="text-left py-3 px-4 font-medium text-gray-500 rounded-tr-xl">操作</th>
              </tr>
            </thead>
            <tbody>
              {volunteers.map(v => (
                <>
                  <tr key={v.id} className="border-b border-gray-50 hover:bg-gray-50 cursor-pointer" onClick={() => toggleExpand(v.id)}>
                    <td className="py-3 px-4 text-gray-400">
                      {expanded.has(v.id) ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </td>
                    <td className="py-3 px-4 font-medium text-gray-900">{v.name}</td>
                    <td className="py-3 px-4 text-gray-500">{v.email}</td>
                    <td className="py-3 px-4 text-gray-500">{v.passportInfo?.nationality || "—"}</td>
                    <td className="py-3 px-4 text-gray-500">{v.groupMembers.map(m => m.group.name).join(", ") || "—"}</td>
                    <td className="py-3 px-4"><Badge variant={statusVariant[v.status]}>{statusLabel[v.status]}</Badge></td>
                    <td className="py-3 px-4">
                      <div className="flex gap-2" onClick={e => e.stopPropagation()}>
                        {v.status !== "APPROVED" && <Button size="sm" variant="primary" onClick={() => updateStatus(v.id, "APPROVED")}>核准</Button>}
                        {v.status !== "REJECTED" && <Button size="sm" variant="danger" onClick={() => updateStatus(v.id, "REJECTED")}>拒絕</Button>}
                        <Button size="sm" variant="outline" onClick={() => setSelected(v)}>詳情</Button>
                      </div>
                    </td>
                  </tr>
                  {expanded.has(v.id) && (
                    <tr key={`${v.id}-expand`} className="bg-blue-50/30 border-b border-gray-100">
                      <td colSpan={7} className="px-8 py-4">
                        <div className="grid grid-cols-3 gap-6 text-sm">
                          <div>
                            <p className="font-medium text-gray-700 mb-2">護照資料</p>
                            {v.passportInfo ? (
                              <>
                                <p className="text-gray-600">號碼：{v.passportInfo.number}</p>
                                <p className="text-gray-600">到期：{fmtDate(v.passportInfo.expiryDate)}</p>
                              </>
                            ) : <p className="text-gray-400">未填寫</p>}
                          </div>
                          <div>
                            <p className="font-medium text-gray-700 mb-2">航班資料</p>
                            {v.flights.length === 0 ? <p className="text-gray-400">未填寫</p> : v.flights.map(f => (
                              <p key={f.id} className="text-gray-600">{f.direction === "INBOUND" ? "入境" : "離境"} {f.flightNumber} · {fmt(f.scheduledAt)}{f.needsPickup ? " · 需接送" : ""}</p>
                            ))}
                          </div>
                          <div>
                            <p className="font-medium text-gray-700 mb-2">住宿</p>
                            {v.roomAssignments.length === 0 ? <p className="text-gray-400">未分配</p> : v.roomAssignments.map((r, i) => (
                              <p key={i} className="text-gray-600">房號：{r.room.roomNumber}</p>
                            ))}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              ))}
            </tbody>
          </table>
          {volunteers.length === 0 && (
            <p className="text-center text-gray-400 py-12">沒有符合條件的志工</p>
          )}
        </CardContent>
      </Card>

      {/* Detail modal */}
      {selected && (
        <Modal open={!!selected} onClose={() => setSelected(null)} title={`志工詳情：${selected.name}`} className="max-w-xl">
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3">
              <div><p className="text-gray-500">電子郵件</p><p className="font-medium">{selected.email}</p></div>
              <div><p className="text-gray-500">電話</p><p className="font-medium">{selected.phone || "—"}</p></div>
              <div><p className="text-gray-500">護照號碼</p><p className="font-medium">{selected.passportInfo?.number || "—"}</p></div>
              <div><p className="text-gray-500">國籍</p><p className="font-medium">{selected.passportInfo?.nationality || "—"}</p></div>
              <div><p className="text-gray-500">護照到期</p><p className="font-medium">{selected.passportInfo ? fmtDate(selected.passportInfo.expiryDate) : "—"}</p></div>
              <div><p className="text-gray-500">報名時間</p><p className="font-medium">{fmtDate(selected.createdAt)}</p></div>
            </div>
            {selected.flights.length > 0 && (
              <div>
                <p className="font-medium text-gray-700 mb-2">航班資料</p>
                <div className="space-y-2">
                  {selected.flights.map(f => (
                    <div key={f.id} className="bg-gray-50 rounded-lg px-3 py-2">
                      <p className="font-medium">{f.direction === "INBOUND" ? "入境" : "離境"} · {f.flightNumber} ({f.airline})</p>
                      <p className="text-gray-500">{fmt(f.scheduledAt)} · {f.airport}</p>
                      {f.needsPickup && <p className="text-blue-600 text-xs mt-0.5">需要機場接送</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="flex gap-2 pt-2">
              {selected.status !== "APPROVED" && <Button onClick={() => updateStatus(selected.id, "APPROVED")}>核准</Button>}
              {selected.status !== "REJECTED" && <Button variant="danger" onClick={() => updateStatus(selected.id, "REJECTED")}>拒絕</Button>}
              {selected.status !== "PENDING" && <Button variant="outline" onClick={() => updateStatus(selected.id, "PENDING")}>重設為待審核</Button>}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
