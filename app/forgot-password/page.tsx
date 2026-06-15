"use client";
import { useState } from "react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    await fetch("/api/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    setLoading(false);
    setSent(true);
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <img src="/dengo-gold.png" alt="Logo" className="h-14 w-auto mx-auto mb-2" />
          <img src="/dengo-wording.png" alt="Dengo volunteers" className="h-8 w-auto mx-auto mb-4" />
          <h1 className="text-xl md:text-2xl font-bold text-gray-900">忘記密碼</h1>
          <p className="text-sm text-gray-500 mt-1">輸入註冊時的電子郵件，我們會寄送重設連結</p>
        </div>
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
          {sent ? (
            <div className="text-center space-y-3">
              <p className="text-sm text-gray-700">如果這個信箱有註冊過，重設密碼連結已寄出，請查收您的電子郵件（連結 1 小時內有效）。</p>
              <Link href="/login" className="inline-block text-sm font-medium hover:underline" style={{ color: '#C0A163' }}>返回登入</Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">電子郵件</label>
                <Input type="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} required />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "寄送中..." : "寄送重設連結"}
              </Button>
            </form>
          )}
        </div>
        <p className="text-center mt-4">
          <Link href="/login" className="text-sm text-gray-400 hover:text-gray-600">← 返回登入</Link>
        </p>
      </div>
    </div>
  );
}
