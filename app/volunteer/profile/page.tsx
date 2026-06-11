"use client";
import { useState, useEffect, useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Trash2 } from "lucide-react";

interface Flight {
  id?: string;
  flightNumber: string;
  airline: string;
  direction: string;
  scheduledAt: string;
  airport: string;
  needsPickup: boolean;
  notes: string;
}

interface Profile {
  name: string;
  phone: string;
  passportInfo: { number: string; nationality: string; expiryDate: string; documentUrl: string } | null;
  flights: Flight[];
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile>({ name: "", phone: "", passportInfo: null, flights: [] });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/profile");
    const data = await res.json();
    setProfile({
      name: data.name || "",
      phone: data.phone || "",
      passportInfo: data.passportInfo
        ? { ...data.passportInfo, expiryDate: data.passportInfo.expiryDate?.slice(0, 10) }
        : { number: "", nationality: "", expiryDate: "", documentUrl: "" },
      flights: (data.flights || []).map((f: Flight) => ({
        ...f,
        scheduledAt: f.scheduledAt ? new Date(f.scheduledAt).toISOString().slice(0, 16) : "",
      })),
    });
  }, []);

  useEffect(() => { load(); }, [load]);

  function addFlight() {
    setProfile(p => ({
      ...p,
      flights: [...p.flights, { flightNumber: "", airline: "", direction: "INBOUND", scheduledAt: "", airport: "", needsPickup: false, notes: "" }],
    }));
  }

  function removeFlight(i: number) {
    setProfile(p => ({ ...p, flights: p.flights.filter((_, idx) => idx !== i) }));
  }

  function setFlight(i: number, field: string, value: string | boolean) {
    setProfile(p => ({ ...p, flights: p.flights.map((f, idx) => idx === i ? { ...f, [field]: value } : f) }));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg("");
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(profile),
    });
    setSaving(false);
    setMsg(res.ok ? "儲存成功！" : "儲存失敗，請稍後再試");
  }

  return (
    <div className="p-8 max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">個人資料</h1>
      <form onSubmit={save} className="space-y-6">
        {/* Basic info */}
        <Card>
          <CardHeader><CardTitle>基本資料</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">姓名</label>
                <Input value={profile.name} onChange={e => setProfile(p => ({ ...p, name: e.target.value }))} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">電話</label>
                <Input value={profile.phone} onChange={e => setProfile(p => ({ ...p, phone: e.target.value }))} />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Passport */}
        <Card>
          <CardHeader><CardTitle>護照資料</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">護照號碼</label>
                <Input value={profile.passportInfo?.number || ""} onChange={e => setProfile(p => ({ ...p, passportInfo: { ...p.passportInfo!, number: e.target.value } }))} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">國籍</label>
                <Input value={profile.passportInfo?.nationality || ""} onChange={e => setProfile(p => ({ ...p, passportInfo: { ...p.passportInfo!, nationality: e.target.value } }))} />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">護照到期日</label>
              <Input type="date" value={profile.passportInfo?.expiryDate || ""} onChange={e => setProfile(p => ({ ...p, passportInfo: { ...p.passportInfo!, expiryDate: e.target.value } }))} />
            </div>
          </CardContent>
        </Card>

        {/* Flights */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>航班資料</CardTitle>
              <Button type="button" variant="outline" size="sm" onClick={addFlight}>
                <Plus className="w-4 h-4" /> 新增航班
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {profile.flights.length === 0 && <p className="text-sm text-gray-400">尚未新增航班</p>}
            {profile.flights.map((f, i) => (
              <div key={i} className="border border-gray-100 rounded-xl p-4 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-700">航班 {i + 1}</span>
                  <button type="button" onClick={() => removeFlight(i)} className="text-red-400 hover:text-red-600 p-1">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">方向</label>
                    <Select value={f.direction} onChange={e => setFlight(i, "direction", e.target.value)}>
                      <option value="INBOUND">抵達（入境）</option>
                      <option value="OUTBOUND">離境（出境）</option>
                    </Select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">航班號碼</label>
                    <Input value={f.flightNumber} onChange={e => setFlight(i, "flightNumber", e.target.value)} placeholder="BR001" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">航空公司</label>
                    <Input value={f.airline} onChange={e => setFlight(i, "airline", e.target.value)} placeholder="長榮航空" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">機場</label>
                    <Input value={f.airport} onChange={e => setFlight(i, "airport", e.target.value)} placeholder="桃園國際機場" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">預定時間</label>
                  <Input type="datetime-local" value={f.scheduledAt} onChange={e => setFlight(i, "scheduledAt", e.target.value)} />
                </div>
                <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                  <input type="checkbox" checked={f.needsPickup} onChange={e => setFlight(i, "needsPickup", e.target.checked)} className="rounded" />
                  需要機場接送
                </label>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">備註</label>
                  <Input value={f.notes} onChange={e => setFlight(i, "notes", e.target.value)} placeholder="選填" />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="flex items-center gap-4">
          <Button type="submit" disabled={saving}>{saving ? "儲存中..." : "儲存變更"}</Button>
          {msg && <p className={`text-sm ${msg.includes("成功") ? "text-green-600" : "text-red-600"}`}>{msg}</p>}
        </div>
      </form>
    </div>
  );
}
