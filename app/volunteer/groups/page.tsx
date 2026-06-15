"use client";
import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { UsersRound, Plus, Trash2, UserPlus } from "lucide-react";

interface GroupMember {
  id: string;
  role: string;
  user: {
    id: string;
    name: string;
    englishNickname: string | null;
    missionRegistrations: { missionId: string; profession: string | null }[];
  };
}

interface Leader {
  id: string;
  name: string;
  englishNickname: string | null;
  missionRegistrations: { missionId: string; profession: string | null }[];
}

interface Group {
  id: string;
  name: string;
  description: string | null;
  startDate: string | null;
  endDate: string | null;
  leader: Leader | null;
  mission: { id: string; name: string } | null;
  members: GroupMember[];
}

interface Mission { id: string; name: string; isActive: boolean; createdAt: string }
interface Candidate { id: string; name: string; email: string }

function personLabel(
  u: { name: string; englishNickname: string | null; missionRegistrations: { missionId: string; profession: string | null }[] },
  missionId: string | undefined
) {
  const base = u.englishNickname ? `${u.englishNickname}(${u.name})` : u.name;
  const profession = missionId
    ? u.missionRegistrations.find(r => r.missionId === missionId)?.profession
    : null;
  return profession ? `${base}・${profession}` : base;
}

function memberLabel(m: GroupMember, missionId: string | undefined) {
  const base = personLabel(m.user, missionId);
  const job = m.role && m.role !== "Member" ? m.role : "";
  return job ? `${base}・${job}` : base;
}

function totalCount(g: Group) {
  const leaderExtra = g.leader && !g.members.some(m => m.user.id === g.leader!.id) ? 1 : 0;
  return g.members.length + leaderExtra;
}

const fmtShort = (d: string) => new Date(d).toLocaleDateString("zh-TW", { month: "numeric", day: "numeric" });

export default function VolunteerGroupsPage() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [missions, setMissions] = useState<Mission[]>([]);
  const [selectedMission, setSelectedMission] = useState("");
  const [viewMode, setViewMode] = useState<"cards" | "list">("cards");
  const [listDateTab, setListDateTab] = useState("");
  // 分組管理（具權限者）
  const [canManage, setCanManage] = useState(false);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [addMemberTo, setAddMemberTo] = useState<Group | null>(null);
  const [newGroup, setNewGroup] = useState({ name: "", description: "", leaderId: "", missionId: "", startDate: "", endDate: "" });
  const [memberForm, setMemberForm] = useState({ userId: "", role: "" });

  const load = useCallback(async () => {
    const [g, m] = await Promise.all([
      fetch("/api/groups").then(r => r.json()),
      fetch("/api/missions").then(r => r.json()),
    ]);
    setGroups(g);
    setMissions(m);
    setSelectedMission(prev => {
      if (prev) return prev;
      const newest = [...m].sort((a: Mission, b: Mission) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
      return newest?.id ?? "";
    });
  }, []);

  useEffect(() => { load(); }, [load]);

  // 是否具「分組管理」權限；有則載入可加入的志工名單
  useEffect(() => {
    fetch("/api/me/access").then(r => r.ok ? r.json() : null).then(a => {
      const ok = !!a && (a.isAdmin || a.permissions.includes("groups"));
      setCanManage(ok);
      if (ok) fetch("/api/groups/candidates").then(r => r.ok ? r.json() : []).then(setCandidates).catch(() => {});
    }).catch(() => {});
  }, []);

  async function addGroup(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/groups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newGroup.name,
        description: newGroup.description || null,
        leaderId: newGroup.leaderId || null,
        missionId: newGroup.missionId,
        startDate: newGroup.startDate || null,
        endDate: newGroup.endDate || null,
      }),
    });
    if (!res.ok) { const d = await res.json().catch(() => null); alert(d?.error || "新增失敗"); return; }
    setShowAdd(false);
    setNewGroup({ name: "", description: "", leaderId: "", missionId: "", startDate: "", endDate: "" });
    load();
  }

  async function deleteGroup(id: string) {
    if (!confirm("確定要刪除此分組？")) return;
    await fetch("/api/groups", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    load();
  }

  async function addMember(e: React.FormEvent) {
    e.preventDefault();
    if (!addMemberTo) return;
    const res = await fetch("/api/groups/members", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ groupId: addMemberTo.id, ...memberForm }),
    });
    if (!res.ok) { const d = await res.json().catch(() => null); alert(d?.error || "加入失敗"); return; }
    setAddMemberTo(null);
    setMemberForm({ userId: "", role: "" });
    load();
  }

  async function removeMember(id: string) {
    await fetch("/api/groups/members", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    load();
  }

  const filteredGroups = groups.filter(g => g.mission?.id === selectedMission);

  const startDates = [...new Set(filteredGroups.map(g => g.startDate ? g.startDate.slice(0, 10) : "未設定"))].sort();
  const activeDateTab = listDateTab && startDates.includes(listDateTab) ? listDateTab : startDates[0] ?? "";
  const listGroups = filteredGroups.filter(g => (g.startDate ? g.startDate.slice(0, 10) : "未設定") === activeDateTab);

  function membersWithLeader(g: Group) {
    const parts: string[] = [];
    if (g.leader) parts.push(`${personLabel(g.leader, g.mission?.id)}(組長)`);
    for (const m of g.members) {
      if (g.leader && m.user.id === g.leader.id) continue;
      parts.push(memberLabel(m, g.mission?.id));
    }
    return parts.join(", ") || "—";
  }

  return (
    <div className="p-4 sm:p-8 max-w-5xl mx-auto">
      <div className="flex flex-wrap items-center gap-4 mb-6">
        <div className="flex items-center gap-3">
          <UsersRound className="w-6 h-6 text-brand" />
          <h1 className="text-xl md:text-2xl font-bold text-gray-900">分組名單</h1>
        </div>
        <select
          className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
          value={selectedMission}
          onChange={e => setSelectedMission(e.target.value)}
        >
          <option value="">請選擇活動</option>
          {missions.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        {canManage && selectedMission && (
          <Button className="ml-auto" onClick={() => { setNewGroup(p => ({ ...p, missionId: selectedMission })); setShowAdd(true); }}>
            <Plus className="w-4 h-4" /> 新增分組
          </Button>
        )}
      </div>

      {!selectedMission && (
        <p className="text-center text-gray-400 py-20">請先在上方選擇活動</p>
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

      {selectedMission && filteredGroups.length === 0 && (
        <p className="text-center text-gray-400 py-16">{canManage ? "此活動尚未建立分組" : "分組尚未公布"}</p>
      )}

      {selectedMission && viewMode === "cards" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredGroups.map(g => (
            <Card key={g.id}>
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-baseline gap-3 flex-wrap">
                    <CardTitle className="font-bold">{g.name}</CardTitle>
                    {g.startDate && g.endDate && (
                      <span className="text-base font-bold text-gray-700">{fmtShort(g.startDate)} ～ {fmtShort(g.endDate)}</span>
                    )}
                  </div>
                  {canManage && (
                    <div className="flex gap-2 shrink-0">
                      <Button size="sm" variant="outline" onClick={() => { setAddMemberTo(g); setMemberForm({ userId: "", role: "" }); }}>
                        <UserPlus className="w-3.5 h-3.5" /> 加入
                      </Button>
                      <button onClick={() => deleteGroup(g.id)} className="p-1.5 text-gray-300 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  )}
                </div>
                {g.description && <p className="text-sm text-gray-500 mt-1">{g.description}</p>}
                <p className="text-xs text-gray-400 mt-1">成員 {totalCount(g)} 位</p>
              </CardHeader>
              <CardContent>
                {g.leader && (
                  <p className="text-sm font-bold text-gray-800 mb-2">組長：{personLabel(g.leader, g.mission?.id)}</p>
                )}
                {g.members.length === 0 ? <p className="text-sm text-gray-400">暫無成員</p> : (
                  <ul className="space-y-1.5">
                    {g.members.map(m => (
                      <li key={m.id} className="flex items-center gap-2 text-sm bg-gray-50 rounded-lg px-3 py-1.5">
                        <span className="font-bold text-gray-800">{personLabel(m.user, g.mission?.id)}</span>
                        {m.role && m.role !== "Member" && <span className="text-gray-500">{m.role}</span>}
                        {canManage && (
                          <button onClick={() => removeMember(m.id)} className="ml-auto text-gray-300 hover:text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {selectedMission && viewMode === "list" && filteredGroups.length > 0 && (
        <>
          <div className="flex gap-1 flex-wrap relative z-10" style={{ marginBottom: '-1px' }}>
            {startDates.map(d => (
              <button
                key={d}
                type="button"
                onClick={() => setListDateTab(d)}
                className="px-4 py-2 text-sm font-medium rounded-t-lg border border-b-0 transition-colors"
                style={activeDateTab === d
                  ? { backgroundColor: '#FAF5EC', borderColor: '#C0A163', color: '#A8894E' }
                  : { backgroundColor: 'white', borderColor: '#e5e7eb', color: '#6b7280' }}
              >
                {d === "未設定" ? d : fmtShort(d)}
              </button>
            ))}
          </div>
          <div className="bg-white rounded-b-xl rounded-tr-xl overflow-hidden" style={{ border: '1px solid #C0A163' }}>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  <th className="text-left py-2 px-3 font-bold text-gray-500">組別</th>
                  <th className="text-left py-2 px-3 font-bold text-gray-500">起訖日</th>
                  <th className="text-left py-2 px-3 font-bold text-gray-500">人數</th>
                  <th className="text-left py-2 px-3 font-bold text-gray-500">成員</th>
                  {canManage && <th className="text-left py-2 px-3 font-bold text-gray-500"></th>}
                </tr>
              </thead>
              <tbody>
                {listGroups.map(g => (
                  <tr key={g.id} className="border-b border-gray-50">
                    <td className="py-2 px-3 font-bold text-gray-900">{g.name}</td>
                    <td className="py-2 px-3 font-bold text-gray-700">
                      {g.startDate && g.endDate ? `${fmtShort(g.startDate)} ～ ${fmtShort(g.endDate)}` : "—"}
                    </td>
                    <td className="py-2 px-3 font-bold text-gray-700">{totalCount(g)}</td>
                    <td className="py-2 px-3 font-bold text-gray-700">{membersWithLeader(g)}</td>
                    {canManage && (
                      <td className="py-2 px-3">
                        <button onClick={() => deleteGroup(g.id)} className="text-gray-300 hover:text-red-500 p-1"><Trash2 className="w-3.5 h-3.5" /></button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {canManage && (
        <Modal open={showAdd} onClose={() => setShowAdd(false)} title="新增分組">
          <form onSubmit={addGroup} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">活動 <span className="text-red-500">*</span></label>
              <select
                className="block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                value={newGroup.missionId}
                onChange={e => setNewGroup(p => ({ ...p, missionId: e.target.value }))}
                required
              >
                <option value="">請選擇活動</option>
                {missions.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">分組名稱 <span className="text-red-500">*</span></label>
              <Input value={newGroup.name} onChange={e => setNewGroup(p => ({ ...p, name: e.target.value }))} required />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">開始日期</label>
                <Input type="date" value={newGroup.startDate} onChange={e => setNewGroup(p => ({ ...p, startDate: e.target.value }))} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">結束日期</label>
                <Input type="date" value={newGroup.endDate} onChange={e => setNewGroup(p => ({ ...p, endDate: e.target.value }))} />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">說明</label>
              <Input value={newGroup.description} onChange={e => setNewGroup(p => ({ ...p, description: e.target.value }))} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">組長</label>
              <select className="block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm" value={newGroup.leaderId} onChange={e => setNewGroup(p => ({ ...p, leaderId: e.target.value }))}>
                <option value="">（不指定）</option>
                {candidates.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
              </select>
            </div>
            <div className="flex gap-3 justify-end">
              <Button type="button" variant="outline" onClick={() => setShowAdd(false)}>取消</Button>
              <Button type="submit">新增</Button>
            </div>
          </form>
        </Modal>
      )}

      {canManage && addMemberTo && (
        <Modal open={!!addMemberTo} onClose={() => setAddMemberTo(null)} title={`加入成員：${addMemberTo.name}`}>
          <form onSubmit={addMember} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">選擇志工</label>
              <select className="block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm" value={memberForm.userId} onChange={e => setMemberForm(p => ({ ...p, userId: e.target.value }))} required>
                <option value="">請選擇...</option>
                {candidates.filter(v => !addMemberTo.members.find(m => m.user.id === v.id)).map(v => (
                  <option key={v.id} value={v.id}>{v.name} ({v.email})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">預計工作</label>
              <Input value={memberForm.role} onChange={e => setMemberForm(p => ({ ...p, role: e.target.value }))} placeholder="牙助/醫師助理" />
            </div>
            <div className="flex gap-3 justify-end">
              <Button type="button" variant="outline" onClick={() => setAddMemberTo(null)}>取消</Button>
              <Button type="submit">加入</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
