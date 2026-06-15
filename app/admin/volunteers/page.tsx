"use client";
import { useState, useEffect, useCallback, Fragment } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { Search, ChevronDown, ChevronUp } from "lucide-react";
import { fmt, fmtDate } from "@/lib/utils";
import { PROFESSIONS, SERVICE_TYPES, DIETARY_OPTIONS, ACCOMMODATION_OPTIONS } from "@/lib/options";

interface MissionReg {
  id: string;
  mission: { id: string; name: string };
  status: string;
  profession: string | null;
  hasExperience: boolean;
  serviceTypes: string[];
  dietary: string | null;
  otherAllergies: string | null;
  accommodation: string | null;
  departureLocation: string | null;
  preferredDeparture: string | null;
  preferredReturn: string | null;
  notes: string | null;
}

interface Volunteer {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  passportName: string | null;
  englishNickname: string | null;
  lineId: string | null;
  gender: string | null;
  status: string;
  permissions: string[];
  createdAt: string;
  passportInfo: { number: string; nationality: string; expiryDate: string; dateOfBirth: string | null } | null;
  flights: { id: string; flightNumber: string; airline: string; direction: string; scheduledAt: string; airport: string; needsPickup: boolean }[];
  groupMembers: { group: { name: string } }[];
  roomAssignments: { room: { roomNumber: string } }[];
  missionRegistrations: MissionReg[];
}

const statusLabel: Record<string, string> = { UNCONFIRMED: "待確認", PENDING: "尚未提供航班資訊", APPROVED: "確認出發", CANCELLED: "取消報名", REJECTED: "取消報名" };
const statusVariant: Record<string, "pink" | "muted" | "warning" | "success" | "danger"> = { UNCONFIRMED: "pink", PENDING: "warning", APPROVED: "success", CANCELLED: "muted", REJECTED: "muted" };

export default function VolunteersPage() {
  const [volunteers, setVolunteers] = useState<Volunteer[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [missionFilter, setMissionFilter] = useState("");
  const [missions, setMissions] = useState<{ id: string; name: string }[]>([]);
  const [selected, setSelected] = useState<Volunteer | null>(null);
  const [editing, setEditing] = useState<Volunteer | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [sort, setSort] = useState<{ key: "status" | "group"; dir: 1 | -1 } | null>(null);

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (statusFilter) params.set("status", statusFilter);
    if (missionFilter) params.set("missionId", missionFilter);
    const res = await fetch(`/api/volunteers?${params}`);
    if (res.ok) setVolunteers(await res.json());
  }, [search, statusFilter, missionFilter]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    fetch("/api/missions").then(r => r.json()).then((ms: { id: string; name: string; createdAt: string }[]) => {
      setMissions(ms.map(m => ({ id: m.id, name: m.name })));
      // 預設篩選為最新建立的活動
      const newest = [...ms].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
      if (newest) setMissionFilter(prev => prev || newest.id);
    }).catch(() => {});
  }, []);

  async function updateStatus(id: string, status: string) {
    await fetch("/api/volunteers", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status }) });
    load();
    if (selected?.id === id) setSelected(prev => prev ? { ...prev, status } : prev);
  }

  async function bulkStatus(status: string) {
    await fetch("/api/volunteers", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids: Array.from(checked), status }) });
    setChecked(new Set());
    load();
  }

  async function bulkConfirm() {
    await fetch("/api/volunteers", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids: Array.from(checked), action: "confirm" }) });
    setChecked(new Set());
    load();
  }

  async function bulkDelete() {
    if (!confirm(`確定刪除選取的 ${checked.size} 位志工？此操作無法復原。`)) return;
    await fetch("/api/volunteers", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids: Array.from(checked) }) });
    setChecked(new Set());
    load();
  }

  function toggleExpand(id: string) {
    setExpanded(prev => { const s = new Set(prev); s.has(id) ? s.delete(id) : s.add(id); return s; });
  }

  function toggleCheck(id: string) {
    setChecked(prev => { const s = new Set(prev); s.has(id) ? s.delete(id) : s.add(id); return s; });
  }

  function toggleCheckAll() {
    setChecked(prev => prev.size === volunteers.length ? new Set() : new Set(volunteers.map(v => v.id)));
  }

  function toggleSort(key: "status" | "group") {
    setSort(prev => prev?.key === key ? (prev.dir === 1 ? { key, dir: -1 } : null) : { key, dir: 1 });
  }

  const STATUS_ORDER = ["UNCONFIRMED", "PENDING", "APPROVED", "CANCELLED", "REJECTED"];
  const sortedVolunteers = sort
    ? [...volunteers].sort((a, b) => {
        if (sort.key === "status") {
          return (STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status)) * sort.dir;
        }
        const ga = a.groupMembers.map(m => m.group.name).join(", ");
        const gb = b.groupMembers.map(m => m.group.name).join(", ");
        return ga.localeCompare(gb, "zh-TW") * sort.dir;
      })
    : volunteers;

  const sortIndicator = (key: "status" | "group") =>
    sort?.key === key ? (sort.dir === 1 ? " ▲" : " ▼") : "";

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">志工清單</h1>

      <div className="flex gap-3 mb-6">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input className="pl-9" placeholder="搜尋姓名或信箱..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Select value={missionFilter} onChange={e => setMissionFilter(e.target.value)} className="w-56">
          <option value="">不分活動</option>
          {missions.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </Select>
        <Select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="w-44">
          <option value="">全部狀態</option>
          <option value="UNCONFIRMED">待確認</option>
          <option value="PENDING">尚未提供航班資訊</option>
          <option value="APPROVED">確認出發</option>
          <option value="CANCELLED">取消報名</option>
        </Select>
      </div>

      <div className="flex items-center gap-3 mb-3 min-h-9">
        <span className="text-sm font-medium text-gray-700">操作</span>
        {checked.size > 0 && (
          <>
            <span className="text-xs text-gray-400">已選 {checked.size} 位</span>
            <Button size="sm" variant="primary" onClick={bulkConfirm}>確認報名</Button>
            <Button size="sm" variant="outline" onClick={() => bulkStatus("UNCONFIRMED")}>待確認</Button>
            <Button size="sm" variant="outline" onClick={() => bulkStatus("CANCELLED")}>取消報名</Button>
            <Button size="sm" variant="danger" onClick={bulkDelete}>刪除</Button>
          </>
        )}
      </div>

      <Card>
        <CardContent className="p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 rounded-t-xl">
                <th className="text-left py-3 px-4 font-medium text-gray-500 rounded-tl-xl"></th>
                <th className="text-left py-3 px-4 font-medium text-gray-500">姓名</th>
                <th className="text-left py-3 px-4 font-medium text-gray-500">英文暱稱</th>
                <th className="text-left py-3 px-4 font-medium text-gray-500">專業職別</th>
                <th className="text-left py-3 px-4 font-medium text-gray-500">個人備註</th>
                <th className="text-left py-3 px-4 font-medium text-gray-500 cursor-pointer select-none hover:text-gray-800" onClick={() => toggleSort("group")}>分組{sortIndicator("group")}</th>
                <th className="text-left py-3 px-4 font-medium text-gray-500 cursor-pointer select-none hover:text-gray-800" onClick={() => toggleSort("status")}>狀態{sortIndicator("status")}</th>
                <th className="text-left py-3 px-4 font-medium text-gray-500 rounded-tr-xl">
                  <input type="checkbox" className="accent-[#C0A163]" checked={volunteers.length > 0 && checked.size === volunteers.length} onChange={toggleCheckAll} />
                </th>
              </tr>
            </thead>
            <tbody>
              {sortedVolunteers.map(v => (
                <Fragment key={v.id}>
                  <tr className="border-b border-gray-50 hover:bg-gray-50 cursor-pointer" onClick={() => toggleExpand(v.id)}>
                    <td className="py-3 px-4 text-gray-400">
                      {expanded.has(v.id) ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </td>
                    <td className="py-3 px-4 font-medium text-gray-900">{v.name}</td>
                    <td className="py-3 px-4 text-gray-500">{v.englishNickname || "—"}</td>
                    <td className="py-3 px-4 text-gray-500">{[...new Set(v.missionRegistrations.map(r => r.profession).filter(Boolean))].join(", ") || "—"}</td>
                    <td className="py-3 px-4 text-gray-500" onClick={e => { e.stopPropagation(); setSelected(v); }}>
                      {(() => {
                        const notes = v.missionRegistrations.map(r => r.notes).filter(Boolean).join("；");
                        if (!notes) return "—";
                        return <span className="cursor-pointer hover:text-brand" title="點擊查看完整備註">{notes.length > 16 ? notes.slice(0, 16) + "…" : notes}</span>;
                      })()}
                    </td>
                    <td className="py-3 px-4 text-gray-500">{v.groupMembers.map(m => m.group.name).join(", ") || "—"}</td>
                    <td className="py-3 px-4"><Badge variant={statusVariant[v.status]}>{statusLabel[v.status]}</Badge></td>
                    <td className="py-3 px-4" onClick={e => e.stopPropagation()}>
                      <input type="checkbox" className="accent-[#C0A163]" checked={checked.has(v.id)} onChange={() => toggleCheck(v.id)} />
                    </td>
                  </tr>
                  {expanded.has(v.id) && (
                    <tr key={`${v.id}-expand`} className="bg-brand-light/30 border-b border-gray-100">
                      <td colSpan={8} className="px-8 py-4">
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
                        <div className="flex gap-2 mt-4" onClick={e => e.stopPropagation()}>
                          <Button size="sm" variant="outline" onClick={() => setSelected(v)}>詳情</Button>
                          <Button size="sm" variant="outline" onClick={() => setEditing(v)}>編輯</Button>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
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
              <div><p className="text-gray-500">狀態</p><Badge variant={statusVariant[selected.status]}>{statusLabel[selected.status]}</Badge></div>
              <div><p className="text-gray-500">電子郵件</p><p className="font-medium">{selected.email}</p></div>
              <div><p className="text-gray-500">電話</p><p className="font-medium">{selected.phone || "—"}</p></div>
              <div>
                <p className="text-gray-500">LINE 暱稱</p>
                <input
                  key={selected.id}
                  defaultValue={selected.lineId ?? ""}
                  placeholder="點擊輸入"
                  className="font-medium w-full bg-transparent border-b border-dashed border-gray-300 focus:outline-none py-0.5"
                  style={{ borderBottomColor: undefined }}
                  onFocus={e => e.target.style.borderBottomColor = '#C0A163'}
                  onBlur={async e => {
                    e.target.style.borderBottomColor = '';
                    const v = e.target.value.trim();
                    if (v === (selected.lineId ?? "")) return;
                    await fetch("/api/volunteers", {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ id: selected.id, lineId: v }),
                    });
                    setSelected(prev => prev ? { ...prev, lineId: v } : prev);
                    load();
                  }}
                  onKeyDown={e => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
                />
              </div>
              <div><p className="text-gray-500">護照號碼</p><p className="font-medium">{selected.passportInfo?.number || "—"}</p></div>
              <div><p className="text-gray-500">國籍</p><p className="font-medium">{selected.passportInfo?.nationality || "—"}</p></div>
              <div><p className="text-gray-500">護照到期</p><p className="font-medium">{selected.passportInfo ? fmtDate(selected.passportInfo.expiryDate) : "—"}</p></div>
              <div><p className="text-gray-500">報名時間</p><p className="font-medium">{fmtDate(selected.createdAt)}</p></div>
            </div>
            {selected.missionRegistrations.some(r => r.notes) && (
              <div>
                <p className="font-medium text-gray-700 mb-2">個人備註</p>
                <div className="space-y-2">
                  {selected.missionRegistrations.filter(r => r.notes).map(r => (
                    <div key={r.id} className="bg-gray-50 rounded-lg px-3 py-2">
                      <p className="text-xs text-gray-400 mb-0.5">{r.mission.name}</p>
                      <p className="text-gray-700 whitespace-pre-wrap">{r.notes}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {selected.flights.length > 0 && (
              <div>
                <p className="font-medium text-gray-700 mb-2">航班資料</p>
                <div className="space-y-2">
                  {selected.flights.map(f => (
                    <div key={f.id} className="bg-gray-50 rounded-lg px-3 py-2">
                      <p className="font-medium">{f.direction === "INBOUND" ? "入境" : "離境"} · {f.flightNumber} ({f.airline})</p>
                      <p className="text-gray-500">{fmt(f.scheduledAt)} · {f.airport}</p>
                      {f.needsPickup && <p className="text-brand text-xs mt-0.5">需要機場接送</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="flex gap-2 pt-2 flex-wrap">
              <Button onClick={async () => {
                await fetch("/api/volunteers", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids: [selected.id], action: "confirm" }) });
                load();
                setSelected(null);
              }}>確認報名</Button>
              {selected.status !== "CANCELLED" && <Button variant="danger" onClick={() => updateStatus(selected.id, "CANCELLED")}>取消報名</Button>}
              {selected.status !== "UNCONFIRMED" && <Button variant="outline" onClick={() => updateStatus(selected.id, "UNCONFIRMED")}>重設為待確認</Button>}
            </div>
          </div>
        </Modal>
      )}

      {/* Edit modal */}
      {editing && (
        <EditVolunteerModal
          volunteer={editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); load(); }}
        />
      )}
    </div>
  );
}

function toDateInput(iso: string | null) {
  return iso ? new Date(iso).toISOString().slice(0, 10) : "";
}

const choiceStyle = (checked: boolean) => checked
  ? { borderColor: '#C0A163', backgroundColor: '#FAF5EC', color: '#A8894E' }
  : { borderColor: '#e5e7eb', color: '#374151' };

function calcAge(dateOfBirth: string) {
  if (!dateOfBirth) return null;
  const dob = new Date(dateOfBirth);
  if (isNaN(dob.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--;
  return age >= 0 ? age : null;
}

function EditVolunteerModal({ volunteer, onClose, onSaved }: {
  volunteer: Volunteer;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [user, setUser] = useState({
    name: volunteer.name,
    email: volunteer.email,
    phone: volunteer.phone ?? "",
    passportName: volunteer.passportName ?? "",
    englishNickname: volunteer.englishNickname ?? "",
    lineId: volunteer.lineId ?? "",
    gender: volunteer.gender ?? "",
    dateOfBirth: volunteer.passportInfo?.dateOfBirth ? volunteer.passportInfo.dateOfBirth.slice(0, 10) : "",
    permissions: volunteer.permissions ?? [],
  });
  function togglePerm(p: string) {
    setUser(u => ({ ...u, permissions: u.permissions.includes(p) ? u.permissions.filter(x => x !== p) : [...u.permissions, p] }));
  }
  const [regs, setRegs] = useState(volunteer.missionRegistrations.map(r => ({
    ...r,
    profession: r.profession ?? "",
    dietary: r.dietary ?? "",
    otherAllergies: r.otherAllergies ?? "",
    accommodation: r.accommodation ?? "",
    departureLocation: r.departureLocation ?? "",
    preferredDeparture: toDateInput(r.preferredDeparture),
    preferredReturn: toDateInput(r.preferredReturn),
    notes: r.notes ?? "",
  })));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"personal" | "regs" | "perms">("personal");

  function setU(field: string, value: string) {
    setUser(u => ({ ...u, [field]: value }));
  }

  function setReg(i: number, field: string, value: string | boolean | string[]) {
    setRegs(rs => rs.map((r, idx) => idx === i ? { ...r, [field]: value } : r));
  }

  function toggleService(i: number, s: string) {
    setRegs(rs => rs.map((r, idx) => {
      if (idx !== i) return r;
      const has = r.serviceTypes.includes(s);
      return { ...r, serviceTypes: has ? r.serviceTypes.filter(x => x !== s) : [...r.serviceTypes, s] };
    }));
  }

  async function save() {
    setSaving(true);
    setError("");
    const res = await fetch("/api/volunteers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: volunteer.id, ...user }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      setError(data?.error || "個人資料儲存失敗");
      setSaving(false);
      return;
    }
    for (const r of regs) {
      const rr = await fetch("/api/volunteers/registration", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: r.id,
          profession: r.profession,
          hasExperience: r.hasExperience,
          serviceTypes: r.serviceTypes,
          dietary: r.dietary,
          otherAllergies: r.otherAllergies,
          accommodation: r.accommodation,
          departureLocation: r.departureLocation,
          preferredDeparture: r.preferredDeparture,
          preferredReturn: r.preferredReturn,
          notes: r.notes,
        }),
      });
      if (!rr.ok) {
        setError(`「${r.mission.name}」報名資料儲存失敗`);
        setSaving(false);
        return;
      }
    }
    setSaving(false);
    onSaved();
  }

  return (
    <Modal open onClose={onClose} title={`編輯志工：${volunteer.name}`} className="max-w-2xl">
      <div className="flex gap-1 border-b border-gray-200 mb-4">
        {[{ k: "personal" as const, l: "個人資料" }, { k: "regs" as const, l: "報名資料" }, { k: "perms" as const, l: "權限" }].map(t => (
          <button
            key={t.k}
            type="button"
            onClick={() => setTab(t.k)}
            className="px-4 py-2 text-sm font-medium -mb-px border-b-2 transition-colors"
            style={tab === t.k
              ? { borderBottomColor: '#C0A163', color: '#A8894E' }
              : { borderBottomColor: 'transparent', color: '#6b7280' }}
          >
            {t.l}
          </button>
        ))}
      </div>
      <div className="space-y-6 text-sm max-h-[60vh] overflow-y-auto pr-1">
        {error && <div className="bg-red-50 text-red-700 text-sm rounded-lg px-4 py-3">{error}</div>}

        {tab === "personal" && (
        <div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">姓名</label>
              <Input value={user.name} onChange={e => setU("name", e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">護照英文名</label>
              <Input value={user.passportName} onChange={e => setU("passportName", e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">英文暱稱</label>
              <Input value={user.englishNickname} onChange={e => setU("englishNickname", e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Line ID</label>
              <Input value={user.lineId} onChange={e => setU("lineId", e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">電子郵件</label>
              <Input type="email" value={user.email} onChange={e => setU("email", e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">電話</label>
              <Input value={user.phone} onChange={e => setU("phone", e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">生日</label>
              <Input type="date" value={user.dateOfBirth} onChange={e => setU("dateOfBirth", e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">性別</label>
              <div className="flex gap-2 items-center">
                {["男", "女"].map(g => (
                  <label key={g} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-sm cursor-pointer" style={choiceStyle(user.gender === g)}>
                    <input type="radio" checked={user.gender === g} onChange={() => setU("gender", g)} className="accent-[#C0A163]" />
                    {g}
                  </label>
                ))}
                {calcAge(user.dateOfBirth) !== null && (
                  <span className="text-sm font-bold" style={{ color: '#A8894E' }}>{calcAge(user.dateOfBirth)} 歲</span>
                )}
              </div>
            </div>
          </div>
        </div>
        )}

        {tab === "regs" && regs.length === 0 && <p className="text-gray-400">此志工尚未報名任何義診活動</p>}

        {tab === "regs" && regs.map((r, i) => (
          <div key={r.id} className="first:pt-0 pt-5 first:border-0 border-t border-gray-100">
            <p className="font-semibold mb-3" style={{ color: '#A8894E' }}>{r.mission.name}</p>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">專業職別</label>
                  <Select value={r.profession} onChange={e => setReg(i, "profession", e.target.value)}>
                    <option value="">未選擇</option>
                    {PROFESSIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </Select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">參加過類似活動</label>
                  <div className="flex gap-2">
                    {[{ v: true, l: "是" }, { v: false, l: "否" }].map(o => (
                      <label key={o.l} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-sm cursor-pointer" style={choiceStyle(r.hasExperience === o.v)}>
                        <input type="radio" checked={r.hasExperience === o.v} onChange={() => setReg(i, "hasExperience", o.v)} className="accent-[#C0A163]" />
                        {o.l}
                      </label>
                    ))}
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">可接受的服務內容</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {SERVICE_TYPES.map(s => {
                    const checked = r.serviceTypes.includes(s);
                    return (
                      <label key={s} className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-xs cursor-pointer" style={choiceStyle(checked)}>
                        <input type="checkbox" checked={checked} onChange={() => toggleService(i, s)} className="accent-[#C0A163]" />
                        {s}
                      </label>
                    );
                  })}
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">個人食物安排</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {DIETARY_OPTIONS.map(d => (
                    <label key={d} className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-xs cursor-pointer" style={choiceStyle(r.dietary === d)}>
                      <input type="radio" checked={r.dietary === d} onChange={() => setReg(i, "dietary", d)} className="accent-[#C0A163]" />
                      {d}
                    </label>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">其他類過敏</label>
                  <Input value={r.otherAllergies} onChange={e => setReg(i, "otherAllergies", e.target.value)} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">啟程地點</label>
                  <Input value={r.departureLocation} onChange={e => setReg(i, "departureLocation", e.target.value)} />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">住宿選擇</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {ACCOMMODATION_OPTIONS.map(a => (
                    <label key={a} className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-xs cursor-pointer" style={choiceStyle(r.accommodation === a)}>
                      <input type="radio" checked={r.accommodation === a} onChange={() => setReg(i, "accommodation", a)} className="accent-[#C0A163]" />
                      {a}
                    </label>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">希望出發日期</label>
                  <Input type="date" value={r.preferredDeparture} onChange={e => setReg(i, "preferredDeparture", e.target.value)} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">希望返程日期</label>
                  <Input type="date" value={r.preferredReturn} onChange={e => setReg(i, "preferredReturn", e.target.value)} />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">個人特別備註</label>
                <Textarea value={r.notes} onChange={e => setReg(i, "notes", e.target.value)} rows={2} />
              </div>
            </div>
          </div>
        ))}

        {tab === "perms" && (
          <div className="space-y-3">
            <p className="text-sm text-gray-500">勾選後，此志工的頁面左側選單會出現對應的後台功能，點擊即可使用與管理員相同的操作。</p>
            <div className="space-y-2">
              {[
                { perm: "inventory", label: "庫存表（檢視）" },
                { perm: "inventory_edit", label: "可編輯庫存表", sub: true },
                { perm: "calendar_edit", label: "編輯行程（可於日程表新增/編輯行程）" },
                { perm: "announcements", label: "發送通知" },
                { perm: "volunteers", label: "志工清單" },
              ].map(p => (
                <label key={p.perm} className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg border cursor-pointer ${p.sub ? "ml-6" : ""}`} style={choiceStyle(user.permissions.includes(p.perm))}>
                  <input type="checkbox" checked={user.permissions.includes(p.perm)} onChange={() => togglePerm(p.perm)} className="accent-[#C0A163]" />
                  <span className="text-sm font-medium">{p.label}</span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="flex gap-2 pt-4 mt-2 border-t border-gray-100">
        <Button onClick={save} disabled={saving} style={{ backgroundColor: '#C0A163' }}>
          {saving ? "儲存中..." : "儲存全部"}
        </Button>
        <Button variant="outline" onClick={onClose}>取消</Button>
      </div>
    </Modal>
  );
}
