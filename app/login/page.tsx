"use client";
import { Suspense, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showThanks, setShowThanks] = useState(searchParams.get("registered") === "1");
  const resetDone = searchParams.get("reset") === "1";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await signIn("credentials", { email, password, redirect: false });
    setLoading(false);
    if (res?.error) {
      setError("電子郵件或密碼錯誤");
    } else {
      router.push("/");
      router.refresh();
    }
  }

  return (
    <>
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
        <form onSubmit={handleSubmit} className="space-y-4">
          {resetDone && (
            <div className="bg-green-50 text-green-700 text-sm rounded-lg px-4 py-3">密碼已重設成功，請使用新密碼登入</div>
          )}
          {error && (
            <div className="bg-red-50 text-red-700 text-sm rounded-lg px-4 py-3">{error}</div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">電子郵件</label>
            <Input type="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} required />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-sm font-medium text-gray-700">密碼</label>
              <Link href="/forgot-password" className="text-xs hover:underline" style={{ color: '#C0A163' }}>忘記密碼？</Link>
            </div>
            <Input type="password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} required />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "登入中..." : "登入"}
          </Button>
        </form>
        <p className="text-center text-sm text-gray-500 mt-6">
          還沒有帳號？{" "}
          <Link href="/register" className="text-brand font-medium hover:underline">立即報名</Link>
        </p>
      </div>

      {/* 感謝報名彈窗 */}
      {showThanks && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-8 text-center">
            <img src="/dengo-gold.png" alt="Logo" className="h-14 w-auto mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2" style={{ color: '#C0A163' }}>感謝您的報名！</h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              感謝您的大愛參與。我們已寄送一封確認信到您的電子郵件，
              請使用您註冊的帳號密碼登入志工服務入口網。
            </p>
            <p className="text-xs text-gray-400 mt-3">報名資料審核通過後即可查看分組與日程</p>
            <Button className="w-full mt-6" onClick={() => setShowThanks(false)}>
              開始登入
            </Button>
          </div>
        </div>
      )}
    </>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-start sm:items-center justify-center bg-gray-50 px-4 pt-10 sm:pt-0">
      <div className="w-full max-w-sm">
        <div className="text-center mb-4 sm:mb-8">
          <img src="/dengo-gold.png" alt="Logo" className="h-12 sm:h-14 w-auto mx-auto mb-3 sm:mb-4" />
          <img src="/dengo-wording.png" alt="Dengo" className="h-5 sm:h-6 w-auto mx-auto mb-2" />
          <p className="text-xl sm:text-2xl font-bold mt-1" style={{ color: '#C0A163' }}>Dentist can go anywhere</p>
        </div>
        <p className="text-center mb-4">
          <Link href="/privacy" className="text-xs text-gray-400 hover:text-gray-600 underline underline-offset-2">隱私權保護聲明</Link>
        </p>
        <Suspense fallback={null}>
          <LoginForm />
        </Suspense>
        <p className="text-center mt-4">
          <Link href="/" className="text-sm text-gray-400 hover:text-gray-600">← 返回首頁</Link>
        </p>
      </div>
    </div>
  );
}
