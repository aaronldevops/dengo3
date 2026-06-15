"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

import { PROFESSIONS, SERVICE_TYPES, DIETARY_OPTIONS, ACCOMMODATION_OPTIONS } from "@/lib/options";

type Mission = { id: string; name: string; isActive: boolean };

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
      <h2 className="text-base font-semibold mb-4" style={{ color: '#A8894E' }}>{title}</h2>
      <div className="space-y-4">{children}</div>
    </div>
  );
}

export default function RegisterPage() {
  const router = useRouter();
  const [missions, setMissions] = useState<Mission[]>([]);
  const [form, setForm] = useState({
    missionId: "",
    name: "", email: "", phone: "", password: "", confirm: "",
    passportName: "", englishNickname: "", lineId: "",
    profession: "", hasExperience: "",
    dietary: "", otherAllergies: "", accommodation: "",
    departureLocation: "", preferredDeparture: "", preferredReturn: "", notes: "",
  });
  const [serviceTypes, setServiceTypes] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/missions")
      .then(r => r.json())
      .then((ms: Mission[]) => setMissions(ms.filter(m => m.isActive)))
      .catch(() => {});
  }, []);

  function set(field: string, value: string) {
    setForm(prev => ({ ...prev, [field]: value }));
  }

  function toggleService(value: string) {
    setServiceTypes(s => s.includes(value) ? s.filter(x => x !== value) : [...s, value]);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!form.missionId) { setError("請選擇要參加的義診活動"); return; }
    if (form.password !== form.confirm) { setError("密碼不一致"); return; }
    if (form.password.length < 8) { setError("密碼至少需要 8 個字元"); return; }
    if (serviceTypes.length === 0) { setError("請至少勾選一項可接受的服務內容"); return; }
    setLoading(true);
    const res = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        confirm: undefined,
        hasExperience: form.hasExperience === "是",
        serviceTypes,
      }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      setError(data?.error || "註冊失敗，請稍後再試");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      router.push("/login?registered=1");
    }
  }

  const radioStyle = (checked: boolean) => checked
    ? { borderColor: '#C0A163', backgroundColor: '#FAF5EC', color: '#A8894E' }
    : { borderColor: '#e5e7eb', color: '#374151' };

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-12">
      <div className="w-full max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <img src="/dengo-gold.png" alt="Logo" className="h-14 w-auto mx-auto mb-4" />
          <h1 className="text-xl md:text-2xl font-bold text-gray-900">志工報名</h1>
          <p className="text-sm text-gray-500 mt-1">填寫以下資料完成報名</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {error && <div className="bg-red-50 text-red-700 text-sm rounded-lg px-4 py-3">{error}</div>}

          <Section title="選擇義診活動">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">義診活動 <span className="text-red-500">*</span></label>
              <select
                value={form.missionId}
                onChange={e => set("missionId", e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
                required
              >
                <option value="">請選擇要參加的義診活動</option>
                {missions.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
              {missions.length === 0 && <p className="text-xs text-gray-400 mt-1">目前沒有開放報名的活動</p>}
            </div>
          </Section>

          <Section title="帳號與個人資料">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">姓名 <span className="text-red-500">*</span></label>
                <Input placeholder="請輸入真實姓名" value={form.name} onChange={e => set("name", e.target.value)} required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">護照英文名 <span className="text-red-500">*</span></label>
                <Input placeholder="如護照所示，例：WANG, XIAO-MING" value={form.passportName} onChange={e => set("passportName", e.target.value)} required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">英文暱稱</label>
                <Input placeholder="選填" value={form.englishNickname} onChange={e => set("englishNickname", e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Line ID <span className="text-red-500">*</span></label>
                <Input placeholder="您的 Line ID" value={form.lineId} onChange={e => set("lineId", e.target.value)} required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">電子郵件 <span className="text-red-500">*</span></label>
                <Input type="email" placeholder="you@example.com" value={form.email} onChange={e => set("email", e.target.value)} required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">電話 <span className="text-red-500">*</span></label>
                <Input type="tel" placeholder="+886 912 345 678" value={form.phone} onChange={e => set("phone", e.target.value)} required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">密碼 <span className="text-red-500">*</span></label>
                <Input type="password" placeholder="至少 8 個字元" value={form.password} onChange={e => set("password", e.target.value)} required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">確認密碼 <span className="text-red-500">*</span></label>
                <Input type="password" placeholder="再次輸入密碼" value={form.confirm} onChange={e => set("confirm", e.target.value)} required />
              </div>
            </div>
          </Section>

          <Section title="專業與服務">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">您想要擔任的專業職別 <span className="text-red-500">*</span></label>
              <select
                value={form.profession}
                onChange={e => set("profession", e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
                required
              >
                <option value="">請選擇職別</option>
                {PROFESSIONS.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">您是否參加過類似活動</label>
              <div className="flex gap-3">
                {["是", "否"].map(v => (
                  <label key={v} className="flex items-center gap-2 px-4 py-2 rounded-lg border text-sm cursor-pointer transition-colors" style={radioStyle(form.hasExperience === v)}>
                    <input type="radio" name="hasExperience" checked={form.hasExperience === v} onChange={() => set("hasExperience", v)} className="accent-[#C0A163]" />
                    {v}
                  </label>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">您可以接受的服務內容（可複選） <span className="text-red-500">*</span></label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {SERVICE_TYPES.map(s => {
                  const checked = serviceTypes.includes(s);
                  return (
                    <label key={s} className="flex items-center gap-2 px-3 py-2 rounded-lg border text-sm cursor-pointer transition-colors" style={radioStyle(checked)}>
                      <input type="checkbox" checked={checked} onChange={() => toggleService(s)} className="accent-[#C0A163]" />
                      {s}
                    </label>
                  );
                })}
              </div>
            </div>
          </Section>

          <Section title="生活安排">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">個人食物安排 <span className="text-red-500">*</span></label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {DIETARY_OPTIONS.map(d => (
                  <label key={d} className="flex items-center gap-2 px-3 py-2 rounded-lg border text-sm cursor-pointer transition-colors" style={radioStyle(form.dietary === d)}>
                    <input type="radio" name="dietary" checked={form.dietary === d} onChange={() => set("dietary", d)} className="accent-[#C0A163]" required />
                    {d}
                  </label>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">其他類過敏</label>
              <Input placeholder="如有其他過敏請說明（選填）" value={form.otherAllergies} onChange={e => set("otherAllergies", e.target.value)} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">住宿選擇 <span className="text-red-500">*</span></label>
              <div className="grid grid-cols-2 gap-2">
                {ACCOMMODATION_OPTIONS.map(a => (
                  <label key={a} className="flex items-center gap-2 px-3 py-2 rounded-lg border text-sm cursor-pointer transition-colors" style={radioStyle(form.accommodation === a)}>
                    <input type="radio" name="accommodation" checked={form.accommodation === a} onChange={() => set("accommodation", a)} className="accent-[#C0A163]" required />
                    {a}
                  </label>
                ))}
              </div>
            </div>
          </Section>

          <Section title="行程">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">啟程地點</label>
              <Input placeholder="例：台北（選填）" value={form.departureLocation} onChange={e => set("departureLocation", e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">希望出發日期 <span className="text-red-500">*</span></label>
                <Input type="date" value={form.preferredDeparture} onChange={e => set("preferredDeparture", e.target.value)} required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">希望返程日期 <span className="text-red-500">*</span></label>
                <Input type="date" value={form.preferredReturn} onChange={e => set("preferredReturn", e.target.value)} required />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">個人特別備註</label>
              <Textarea placeholder="其他想告訴我們的事（選填）" value={form.notes} onChange={e => set("notes", e.target.value)} rows={3} />
            </div>
          </Section>

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "送出中..." : "完成報名"}
          </Button>
        </form>

        <p className="text-center text-sm text-gray-500 mt-6">
          已有帳號？{" "}
          <Link href="/login" className="text-brand font-medium hover:underline">立即登入</Link>
        </p>
        <p className="text-center mt-2 text-xs text-gray-400">報名後請登入系統查看後續詳情</p>
      </div>
    </div>
  );
}
