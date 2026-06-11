import Link from "next/link";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";

export default async function Home() {
  const session = await auth();
  if (session?.user) {
    const role = session.user.role;
    if (role === "ADMIN" || role === "COORDINATOR") redirect("/admin/dashboard");
    else redirect("/volunteer/dashboard");
  }

  const announcements = await prisma.announcement.findMany({
    where: { isPublic: true },
    orderBy: { publishedAt: "desc" },
    take: 5,
    include: { author: { select: { name: true } } },
  });

  const publicQA = await prisma.qA.findMany({
    where: { isPublic: true, answer: { not: null } },
    orderBy: { createdAt: "desc" },
    take: 5,
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
      {/* Hero */}
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-lg">志</div>
            <span className="text-lg font-semibold text-gray-900">志工管理系統</span>
          </div>
          <div className="flex gap-3">
            <Link href="/login" className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-blue-600 transition-colors">登入</Link>
            <Link href="/register" className="px-4 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">立即報名</Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-12">
        {/* Hero section */}
        <div className="text-center mb-16">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">歡迎加入志工團隊</h1>
          <p className="text-lg text-gray-600 mb-8 max-w-2xl mx-auto">完整的志工管理平台，從報名到活動結束，讓每一位志工都能獲得最佳體驗。</p>
          <div className="flex gap-4 justify-center">
            <Link href="/register" className="px-6 py-3 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 transition-colors shadow-sm">立即報名</Link>
            <Link href="/groups" className="px-6 py-3 bg-white text-gray-700 font-medium rounded-xl border border-gray-200 hover:bg-gray-50 transition-colors">查看分組</Link>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Announcements */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">最新公告</h2>
            {announcements.length === 0 ? (
              <p className="text-gray-400 text-sm">目前沒有公告</p>
            ) : (
              <ul className="space-y-4">
                {announcements.map((a) => (
                  <li key={a.id} className="border-b border-gray-50 pb-4 last:border-0 last:pb-0">
                    <p className="font-medium text-gray-800 text-sm">{a.title}</p>
                    <p className="text-gray-500 text-xs mt-1 line-clamp-2">{a.content}</p>
                    <p className="text-gray-400 text-xs mt-1">{a.author.name} · {new Date(a.publishedAt).toLocaleDateString("zh-TW")}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Public Q&A */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">常見問答</h2>
            {publicQA.length === 0 ? (
              <p className="text-gray-400 text-sm">目前沒有問答</p>
            ) : (
              <ul className="space-y-4">
                {publicQA.map((q) => (
                  <li key={q.id} className="border-b border-gray-50 pb-4 last:border-0 last:pb-0">
                    <p className="font-medium text-gray-800 text-sm">Q: {q.question}</p>
                    <p className="text-blue-700 text-sm mt-1">A: {q.answer}</p>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-4">
              <Link href="/login" className="text-sm text-blue-600 hover:underline">登入後提問 →</Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
