"use client";
import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusMessage } from "@/components/ui/status-message";
import { Plus, Trash2, ArrowLeft } from "lucide-react";
import { PROFESSIONS, SERVICE_TYPES, DIETARY_OPTIONS, ACCOMMODATION_OPTIONS } from "@/lib/options";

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

interface Registration {
  id: string;
  mission: { id: string; name: string };
  profession: string;
  hasExperience: boolean;
  serviceTypes: string[];
  dietary: string;
  otherAllergies: string;
  accommodation: string;
  departureLocation: string;
  preferredDeparture: string;
  preferredReturn: string;
  notes: string;
}

const choiceStyle = (checked: boolean) => checked
  ? { borderColor: '#C0A163', backgroundColor: '#FAF5EC', color: '#A8894E' }
  : { borderColor: '#e5e7eb', color: '#374151' };

export default function RegistrationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [flights, setFlights] = useState<Flight[]>([]);
  const [reg, setRegState] = useState<Registration | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/profile");
    const data = await res.json();
    setFlights((data.flights || []).map((f: Flight) => ({
      ...f,
      scheduledAt: f.scheduledAt ? new Date(f.scheduledAt).toISOString().slice(0, 16) : "",
      notes: f.notes || "",
    })));
    const found = (data.missionRegistrations || []).find((r: { id: string }) => r.id === id);
    if (!found) { setNotFound(true); return; }
    setRegState({
      id: found.id,
      mission: found.mission,
      profession: found.profession || "",
      hasExperience: !!found.hasExperience,
      serviceTypes: found.serviceTypes || [],
      dietary: found.dietary || "",
      otherAllergies: found.otherAllergies || "",
      accommodation: found.accommodation || "",
      departureLocation: found.departureLocation || "",
      preferredDeparture: found.preferredDeparture ? found.preferredDeparture.slice(0, 10) : "",
      preferredReturn: found.preferredReturn ? found.preferredReturn.slice(0, 10) : "",
      notes: found.notes || "",
    });
  }, [id]);

  useEffect(() => { load(); }, [load]);

  function addFlight() {
    setFlights(fs => [...fs, { flightNumber: "", airline: "", direction: "INBOUND", scheduledAt: "", airport: "", needsPickup: true, notes: "" }]);
  }

  function removeFlight(i: number) {
    setFlights(fs => fs.filter((_, idx) => idx !== i));
  }

  function setFlight(i: number, field: string, value: string | boolean) {
    setFlights(fs => fs.map((f, idx) => idx === i ? { ...f, [field]: value } : f));
  }

  function setReg(field: string, value: string | boolean | string[]) {
    setRegState(r => r ? { ...r, [field]: value } : r);
  }

  function toggleService(s: string) {
    setRegState(r => {
      if (!r) return r;
      const has = r.serviceTypes.includes(s);
      return { ...r, serviceTypes: has ? r.serviceTypes.filter(x => x !== s) : [...r.serviceTypes, s] };
    });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!reg) return;
    setSaving(true);
    setMsg("");
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ flights, registrations: [reg] }),
    });
    setSaving(false);
    if (res.ok) {
      setMsg("儲存成功！");
    } else {
      const data = await res.json().catch(() => null);
      setMsg(data?.error || "儲存失敗，請稍後再試");
    }
  }

  if (notFound) {
    return (
      <div className="p-4 sm:p-8 max-w-3xl mx-auto text-center py-20">
        <p className="text-gray-400 mb-4">找不到這筆報名記錄</p>
        <Link href="/volunteer/registrations" className="text-sm hover:underline" style={{ color: '#C0A163' }}>← 返回報名和航班</Link>
      </div>
    );
  }

  if (!reg) {
    return <div className="p-4 sm:p-8 max-w-3xl mx-auto text-gray-400 text-sm">載入中...</div>;
  }

  return (
    <div className="p-4 sm:p-8 max-w-3xl mx-auto">
      <Link href="/volunteer/registrations" className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-4">
        <ArrowLeft className="w-4 h-4" /> 返回報名和航班
      </Link>
      <h1 className="text-xl md:text-2xl font-bold text-gray-900 mb-3">{reg.mission.name}</h1>
      <div className="flex items-center gap-4 mb-6">
        <Button type="submit" form="reg-form" disabled={saving}>{saving ? "儲存中..." : "儲存變更"}</Button>
        <StatusMessage message={msg} />
      </div>

      <form id="reg-form" onSubmit={save} className="space-y-6">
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
            {flights.length === 0 && <p className="text-sm text-gray-400">尚未新增航班</p>}
            {flights.map((f, i) => (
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

        {/* Registration detail */}
        <Card>
          <CardHeader><CardTitle>報名資料</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">專業職別</label>
                <Select value={reg.profession} onChange={e => setReg("profession", e.target.value)}>
                  <option value="">未選擇</option>
                  {PROFESSIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </Select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">參加過類似活動</label>
                <div className="flex gap-2">
                  {[{ v: true, l: "是" }, { v: false, l: "否" }].map(o => (
                    <label key={o.l} className="flex items-center gap-1.5 px-3 py-2 rounded-lg border text-sm cursor-pointer" style={choiceStyle(reg.hasExperience === o.v)}>
                      <input type="radio" checked={reg.hasExperience === o.v} onChange={() => setReg("hasExperience", o.v)} className="accent-[#C0A163]" />
                      {o.l}
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">可接受的服務內容（可複選）</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {SERVICE_TYPES.map(s => {
                  const checked = reg.serviceTypes.includes(s);
                  return (
                    <label key={s} className="flex items-center gap-2 px-3 py-2 rounded-lg border text-sm cursor-pointer" style={choiceStyle(checked)}>
                      <input type="checkbox" checked={checked} onChange={() => toggleService(s)} className="accent-[#C0A163]" />
                      {s}
                    </label>
                  );
                })}
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">個人食物安排</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {DIETARY_OPTIONS.map(d => (
                  <label key={d} className="flex items-center gap-2 px-3 py-2 rounded-lg border text-sm cursor-pointer" style={choiceStyle(reg.dietary === d)}>
                    <input type="radio" checked={reg.dietary === d} onChange={() => setReg("dietary", d)} className="accent-[#C0A163]" />
                    {d}
                  </label>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">其他類過敏</label>
                <Input value={reg.otherAllergies} onChange={e => setReg("otherAllergies", e.target.value)} placeholder="選填" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">啟程地點</label>
                <Input value={reg.departureLocation} onChange={e => setReg("departureLocation", e.target.value)} placeholder="選填" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">住宿選擇</label>
              <div className="grid grid-cols-2 gap-2">
                {ACCOMMODATION_OPTIONS.map(a => (
                  <label key={a} className="flex items-center gap-2 px-3 py-2 rounded-lg border text-sm cursor-pointer" style={choiceStyle(reg.accommodation === a)}>
                    <input type="radio" checked={reg.accommodation === a} onChange={() => setReg("accommodation", a)} className="accent-[#C0A163]" />
                    {a}
                  </label>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">希望出發日期</label>
                <Input type="date" value={reg.preferredDeparture} onChange={e => setReg("preferredDeparture", e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">希望返程日期</label>
                <Input type="date" value={reg.preferredReturn} onChange={e => setReg("preferredReturn", e.target.value)} />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">個人特別備註</label>
              <Textarea value={reg.notes} onChange={e => setReg("notes", e.target.value)} rows={2} placeholder="選填" />
            </div>
          </CardContent>
        </Card>

        <div className="flex items-center gap-4">
          <Button type="submit" disabled={saving}>{saving ? "儲存中..." : "儲存變更"}</Button>
          <StatusMessage message={msg} />
        </div>
      </form>
    </div>
  );
}
