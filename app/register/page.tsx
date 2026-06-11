"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirm: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function set(field: string, value: string) {
    setForm(prev => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirm) { setError("密碼不一致"); return; }
    if (form.password.length < 8) { setError("密碼至少需要 8 個字元"); return; }
    setLoading(true);
    const res = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: form.name, email: form.email, phone: form.phone, password: form.password }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json();
      setError(data.error || "註冊失敗，請稍後再試");
    } else {
      router.push("/login?registered=1");
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center text-white font-bold text-2xl mx-auto mb-4">志</div>
          <h1 className="text-2xl font-bold text-gray-900">志工報名</h1>
          <p className="text-sm text-gray-500 mt-1">填寫基本資料完成報名</p>
        </div>
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <div className="bg-red-50 text-red-700 text-sm rounded-lg px-4 py-3">{error}</div>}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">姓名 *</label>
              <Input placeholder="請輸入真實姓名" value={form.name} onChange={e => set("name", e.target.value)} required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">電子郵件 *</label>
              <Input type="email" placeholder="you@example.com" value={form.email} onChange={e => set("email", e.target.value)} required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">電話</label>
              <Input type="tel" placeholder="+886 912 345 678" value={form.phone} onChange={e => set("phone", e.target.value)} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">密碼 *</label>
              <Input type="password" placeholder="至少 8 個字元" value={form.password} onChange={e => set("password", e.target.value)} required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">確認密碼 *</label>
              <Input type="password" placeholder="再次輸入密碼" value={form.confirm} onChange={e => set("confirm", e.target.value)} required />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "送出中..." : "完成報名"}
            </Button>
          </form>
          <p className="text-center text-sm text-gray-500 mt-6">
            已有帳號？{" "}
            <Link href="/login" className="text-blue-600 font-medium hover:underline">立即登入</Link>
          </p>
        </div>
        <p className="text-center mt-4 text-xs text-gray-400">報名後需等候管理員審核</p>
      </div>
    </div>
  );
}
