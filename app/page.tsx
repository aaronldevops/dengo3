import Link from "next/link";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { AnnouncementCarousel } from "@/components/announcement-carousel";

export default async function Home() {
  const session = await auth();
  if (session?.user) {
    const role = session.user.role;
    if (role === "ADMIN" || role === "COORDINATOR") redirect("/admin/dashboard");
    else redirect("/volunteer/dashboard");
  }

  const announcements = await prisma.announcement.findMany({
    where: { isPublic: true, mission: { isActive: true } },
    orderBy: { publishedAt: "desc" },
    take: 5,
    include: { author: { select: { name: true } } },
  });

  const publicQA = await prisma.qA.findMany({
    where: { isPublic: true, answer: { not: null } },
    orderBy: { createdAt: "desc" },
    take: 5,
  });

  const missions = await prisma.medicalMission.findMany({
    where: { isActive: true },
    orderBy: { startDate: "asc" },
    select: { id: true, name: true },
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-light via-white to-brand-muted">
      {/* Hero */}
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src="/dengo-gold.png" alt="Logo" className="h-9 w-auto" />
            <span className="text-lg font-semibold" style={{ color: '#C0A163' }}>Dengo volunteers</span>
          </div>
          <div className="flex gap-3">
            <Link href="/login" className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-brand transition-colors">登入</Link>
            <Link href="/register" className="px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors" style={{ backgroundColor: '#C0A163' }}>立即報名</Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-12">
        {/* Hero section */}
        <div className="text-center mb-16">
          <h1 className="text-4xl font-bold text-gray-900 mb-4"></h1>
          {missions.length > 0 && (
            <p className="text-2xl font-semibold mb-4" style={{ color: '#C0A163' }}>
              {missions.map(m => m.name).join("・")}
            </p>
          )}
          <p className="text-lg text-gray-600 mb-8 max-w-2xl mx-auto">這裡從報名到活動期間給您最必要的支援</p>
          <div className="flex gap-4 justify-center">
            <Link href="/login" className="px-6 py-3 text-white font-medium rounded-xl transition-colors shadow-sm" style={{ backgroundColor: '#C0A163' }}>登入</Link>
            <Link href="/groups" className="px-6 py-3 bg-white text-gray-700 font-medium rounded-xl border border-gray-200 hover:bg-gray-50 transition-colors">查看分組</Link>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Announcements */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
            {announcements.length === 0 ? (
              <p className="text-gray-400 text-sm">目前沒有公告</p>
            ) : (
              <ul className="space-y-4">
                {announcements.map((a) => (
                  <li key={a.id} className="border-b border-gray-50 pb-4 last:border-0 last:pb-0">
                    <div className="flex flex-col sm:flex-row gap-4">
                      <div className="flex-1 min-w-0">
                        <h2 className="text-xl font-semibold text-gray-900 mb-1">{a.title}</h2>
                        <p className="text-gray-500 text-base mt-1 whitespace-pre-wrap">{a.content}</p>
                        <p className="text-gray-400 text-sm mt-1">{a.author.name} · {new Date(a.publishedAt).toLocaleDateString("zh-TW")}</p>
                      </div>
                      {a.imageUrls?.length > 0 && (
                        <div className="w-full sm:w-1/3 flex-shrink-0">
                          <AnnouncementCarousel images={a.imageUrls} captions={a.imageCaptions} alt={a.title} />
                        </div>
                      )}
                    </div>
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
                    <p className="text-brand-dark text-sm mt-1">A: {q.answer}</p>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-4">
              <Link href="/login" className="text-sm text-brand hover:underline">登入後提問 →</Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
