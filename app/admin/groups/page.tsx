"use client";
import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Plus, Trash2, UserPlus, UsersRound } from "lucide-react";

interface GroupMember { id: string; user: { id: string; name: string; email: string }; role: string }
interface Group { id: string; name: string; description: string | null; leader: { name: string } | null; members: GroupMember[] }
interface Volunteer { id: string; name: string; email: string }

export default function AdminGroupsPage() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [volunteers, setVolunteers] = useState<Volunteer[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [addMemberTo, setAddMemberTo] = useState<Group | null>(null);
  const [newGroup, setNewGroup] = useState({ name: "", description: "", leaderId: "" });
  const [memberForm, setMemberForm] = useState({ userId: "", role: "Member" });

  const load = useCallback(async () => {
    const [g, v] = await Promise.all([
      fetch("/api/groups").then(r => r.json()),
      fetch("/api/volunteers?status=APPROVED").then(r => r.json()),
    ]);
    setGroups(g);
    setVolunteers(v);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function addGroup(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/groups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newGroup.name, description: newGroup.description || null, leaderId: newGroup.leaderId || null }),
    });
    setShowAdd(false);
    setNewGroup({ name: "", description: "", leaderId: "" });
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
    if (!res.ok) { const d = await res.json(); alert(d.error); return; }
    setAddMemberTo(null);
    setMemberForm({ userId: "", role: "Member" });
    load();
  }

  async function removeMember(id: string) {
    await fetch("/api/groups/members", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    load();
  }

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <UsersRound className="w-6 h-6 text-blue-600" />
          <h1 className="text-2xl font-bold text-gray-900">分組管理</h1>
        </div>
        <Button onClick={() => setShowAdd(true)}><Plus className="w-4 h-4" /> 新增分組</Button>
      </div>

      {groups.length === 0 && <p className="text-center text-gray-400 py-16">尚未建立分組</p>}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {groups.map(g => (
          <Card key={g.id}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>{g.name}</CardTitle>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => { setAddMemberTo(g); setMemberForm({ userId: "", role: "Member" }); }}>
                    <UserPlus className="w-3.5 h-3.5" /> 加入
                  </Button>
                  <button onClick={() => deleteGroup(g.id)} className="p-1.5 text-gray-300 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
              {g.description && <p className="text-sm text-gray-500 mt-1">{g.description}</p>}
              {g.leader && <p className="text-xs text-gray-400">組長：{g.leader.name}</p>}
            </CardHeader>
            <CardContent>
              <p className="text-xs font-medium text-gray-500 mb-2">{g.members.length} 位成員</p>
              {g.members.length === 0 ? <p className="text-sm text-gray-400">暫無成員</p> : (
                <ul className="space-y-1.5">
                  {g.members.map(m => (
                    <li key={m.id} className="flex items-center justify-between text-sm bg-gray-50 rounded-lg px-3 py-1.5">
                      <div>
                        <span className="text-gray-700">{m.user.name}</span>
                        {m.role !== "Member" && <span className="text-xs text-blue-600 ml-1.5">({m.role})</span>}
                      </div>
                      <button onClick={() => removeMember(m.id)} className="text-gray-300 hover:text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="新增分組">
        <form onSubmit={addGroup} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">分組名稱 *</label>
            <Input value={newGroup.name} onChange={e => setNewGroup(p => ({ ...p, name: e.target.value }))} required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">說明</label>
            <Input value={newGroup.description} onChange={e => setNewGroup(p => ({ ...p, description: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">組長</label>
            <select className="block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm" value={newGroup.leaderId} onChange={e => setNewGroup(p => ({ ...p, leaderId: e.target.value }))}>
              <option value="">（不指定）</option>
              {volunteers.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
            </select>
          </div>
          <div className="flex gap-3 justify-end">
            <Button type="button" variant="outline" onClick={() => setShowAdd(false)}>取消</Button>
            <Button type="submit">新增</Button>
          </div>
        </form>
      </Modal>

      {addMemberTo && (
        <Modal open={!!addMemberTo} onClose={() => setAddMemberTo(null)} title={`加入成員：${addMemberTo.name}`}>
          <form onSubmit={addMember} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">選擇志工</label>
              <select className="block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm" value={memberForm.userId} onChange={e => setMemberForm(p => ({ ...p, userId: e.target.value }))} required>
                <option value="">請選擇...</option>
                {volunteers.filter(v => !addMemberTo.members.find(m => m.user.id === v.id)).map(v => (
                  <option key={v.id} value={v.id}>{v.name} ({v.email})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">角色</label>
              <Input value={memberForm.role} onChange={e => setMemberForm(p => ({ ...p, role: e.target.value }))} placeholder="Member / Leader..." />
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
