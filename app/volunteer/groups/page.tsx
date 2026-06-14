"use client";
import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { UsersRound } from "lucide-react";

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
          <h1 className="text-2xl font-bold text-gray-900">分組名單</h1>
        </div>
        <select
          className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
          value={selectedMission}
          onChange={e => setSelectedMission(e.target.value)}
        >
          <option value="">請選擇活動</option>
          {missions.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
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
        <p className="text-center text-gray-400 py-16">分組尚未公布</p>
      )}

      {selectedMission && viewMode === "cards" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredGroups.map(g => (
            <Card key={g.id}>
              <CardHeader>
                <CardTitle className="font-bold">{g.name}</CardTitle>
                {g.startDate && g.endDate && (
                  <p className="text-xs font-bold text-gray-700 mt-1">{fmtShort(g.startDate)} ～ {fmtShort(g.endDate)}</p>
                )}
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
                      <li key={m.id} className="text-sm bg-gray-50 rounded-lg px-3 py-1.5">
                        <span className="font-bold text-gray-800">{memberLabel(m, g.mission?.id)}</span>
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
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
