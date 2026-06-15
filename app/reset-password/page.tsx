"use client";
import { Suspense, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

function ResetPasswordForm() {
  const router = useRouter();
  const token = useSearchParams().get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (password !== confirm) { setError("密碼不一致"); return; }
    setLoading(true);
    const res = await fetch("/api/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, password }),
    });
    setLoading(false);
    if (res.ok) {
      router.push("/login?reset=1");
    } else {
      const data = await res.json().catch(() => null);
      setError(data?.error || "重設失敗，請稍後再試");
    }
  }

  if (!token) {
    return (
      <div className="text-center space-y-3">
        <p className="text-sm text-gray-700">連結無效，請重新申請重設密碼。</p>
        <Link href="/forgot-password" className="inline-block text-sm font-medium hover:underline" style={{ color: '#C0A163' }}>重新申請</Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <div className="bg-red-50 text-red-700 text-sm rounded-lg px-4 py-3">{error}</div>}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">新密碼</label>
        <Input type="password" placeholder="至少 8 個字元" value={password} onChange={e => setPassword(e.target.value)} required />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">確認新密碼</label>
        <Input type="password" placeholder="再次輸入新密碼" value={confirm} onChange={e => setConfirm(e.target.value)} required />
      </div>
      <Button type="submit" className="w-full" disabled={loading}>
        {loading ? "設定中..." : "設定新密碼"}
      </Button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <img src="/dengo-gold.png" alt="Logo" className="h-14 w-auto mx-auto mb-2" />
          <img src="/dengo-wording.png" alt="Dengo volunteers" className="h-8 w-auto mx-auto mb-4" />
          <h1 className="text-xl md:text-2xl font-bold text-gray-900">重設密碼</h1>
        </div>
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
          <Suspense fallback={<p className="text-sm text-gray-400 text-center">載入中...</p>}>
            <ResetPasswordForm />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
